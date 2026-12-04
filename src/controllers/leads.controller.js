
import mongoose from "mongoose";
import ContactMessage from "../models/ContactMessage.js";

const escapeRegex = (value) =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const LEAD_LIST_FIELDS =
    "_id name email phone message organisationType enquiryType source sourceOrigin status followUpAt isArchived createdAt updatedAt";

export const getLeads = async (req, res, next) => {
    try {
        const {
            page,
            limit,
            search,
            status,
            archive,
            sortOrder,
            source,
        } = req.validatedQuery;

        const filter = {};

        if (archive === "active") {
            filter.isArchived = { $ne: true };
        }

        if (archive === "archived") {
            filter.isArchived = true;
        }

        if (status) {
            filter.status = status;
        }

        if (source) {
            filter.source = source;
        }

        if (search) {
            const searchRegex = new RegExp(escapeRegex(search), "i");

            filter.$or = [
                { name: searchRegex },
                { email: searchRegex },
                { phone: searchRegex },
                { message: searchRegex },
                { organisationType: searchRegex },
                { enquiryType: searchRegex },
                { source: searchRegex },
            ];
        }

        const skip = (page - 1) * limit;
        const direction = sortOrder === "asc" ? 1 : -1;

        const [leads, total] = await Promise.all([
            ContactMessage.find(filter)
                .select(LEAD_LIST_FIELDS)
                .sort({
                    createdAt: direction,
                    _id: direction,
                })
                .skip(skip)
                .limit(limit)
                .lean(),

            ContactMessage.countDocuments(filter),
        ]);

        return res.status(200).json({
            success: true,
            data: {
                leads,
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages: Math.ceil(total / limit),
                    hasNextPage: page * limit < total,
                    hasPrevPage: page > 1,
                },
            },
        });
    } catch (error) {
        next(error);
    }
};

export const getLeadById = async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid lead ID.",
            });
        }

        const lead = await ContactMessage.findById(req.params.id)
            .populate("notes.createdBy", "name email")
            .lean();

        if (!lead) {
            return res.status(404).json({
                success: false,
                message: "Lead not found.",
            });
        }

        return res.status(200).json({
            success: true,
            data: { lead },
        });
    } catch (error) {
        next(error);
    }
};

export const updateLeadStatus = async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid lead ID.",
            });
        }

        const { status } = req.validatedBody;

        const lead = await ContactMessage.findByIdAndUpdate(
            req.params.id,
            { $set: { status } },
            {
                new: true,
                runValidators: true,
            },
        ).select(LEAD_LIST_FIELDS);

        if (!lead) {
            return res.status(404).json({
                success: false,
                message: "Lead not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Lead status updated successfully.",
            data: { lead },
        });
    } catch (error) {
        next(error);
    }
};

export const updateLead = async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid lead ID.",
            });
        }

        const { note, followUpAt } = req.validatedBody;
        const update = {};

        if (followUpAt !== undefined) {
            update.$set = {
                followUpAt:
                    followUpAt === null ? null : new Date(followUpAt),
            };
        }

        if (note) {
            update.$push = {
                notes: {
                    body: note,
                    createdBy: req.admin._id,
                    createdAt: new Date(),
                },
            };
        }

        const lead = await ContactMessage.findByIdAndUpdate(
            req.params.id,
            update,
            {
                new: true,
                runValidators: true,
            },
        ).populate("notes.createdBy", "name email");

        if (!lead) {
            return res.status(404).json({
                success: false,
                message: "Lead not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Lead information updated successfully.",
            data: { lead },
        });
    } catch (error) {
        next(error);
    }
};

export const archiveLead = async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid lead ID.",
            });
        }

        const { isArchived } = req.validatedBody;

        const lead = await ContactMessage.findByIdAndUpdate(
            req.params.id,
            { $set: { isArchived } },
            {
                new: true,
                runValidators: true,
            },
        ).select("_id name status isArchived updatedAt");

        if (!lead) {
            return res.status(404).json({
                success: false,
                message: "Lead not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: isArchived
                ? "Lead archived successfully."
                : "Lead restored successfully.",
            data: { lead },
        });
    } catch (error) {
        next(error);
    }
};

// POST /api/leads
// Create a lead manually from the CRM.
export const createLead = async (req, res, next) => {
    try {
        const lead = await ContactMessage.create({
            ...req.validatedBody,

            // These fields are controlled by the backend.
            source: "Manual Entry",
            sourceOrigin: null,
            status: "New",
            assignedTo: null,
            notes: [],
            followUpAt: null,
            isArchived: false,
        });

        return res.status(201).json({
            success: true,
            message: "Lead created successfully.",
            data: {
                lead: {
                    _id: lead._id,
                    name: lead.name,
                    email: lead.email,
                    phone: lead.phone,
                    message: lead.message,
                    organisationType: lead.organisationType,
                    enquiryType: lead.enquiryType,
                    source: lead.source,
                    status: lead.status,
                    followUpAt: lead.followUpAt,
                    isArchived: lead.isArchived,
                    createdAt: lead.createdAt,
                },
            },
        });
    } catch (error) {
        next(error);
    }
};

export const getLeadAnalytics = async (req, res, next) => {
    try {
        const now = new Date();

        // Use UTC calendar days for consistent reporting.
        const today = new Date(
            Date.UTC(
                now.getUTCFullYear(),
                now.getUTCMonth(),
                now.getUTCDate(),
            ),
        );

        const currentStart = new Date(today);
        currentStart.setUTCDate(currentStart.getUTCDate() - 6);

        const previousStart = new Date(currentStart);
        previousStart.setUTCDate(previousStart.getUTCDate() - 7);

        const tomorrow = new Date(today);
        tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);

        // Exclude archived records from active dashboard metrics.
        const activeFilter = {
            isArchived: { $ne: true },
        };

        const [
            totalLeads,
            activeLeads,
            newInquiries,
            qualifiedLeads,
            convertedLeads,
            archivedLeads,
            trendResults,
            sourceResults,
        ] = await Promise.all([
            ContactMessage.countDocuments({}),

            ContactMessage.countDocuments(activeFilter),

            ContactMessage.countDocuments({
                ...activeFilter,
                status: "New",
            }),

            ContactMessage.countDocuments({
                ...activeFilter,
                status: "Qualified",
            }),

            ContactMessage.countDocuments({
                ...activeFilter,
                status: "Converted",
            }),

            ContactMessage.countDocuments({
                isArchived: true,
            }),

            // Current seven days and previous seven days.
            ContactMessage.aggregate([
                {
                    $match: {
                        ...activeFilter,
                        createdAt: {
                            $gte: previousStart,
                            $lt: tomorrow,
                        },
                    },
                },
                {
                    $group: {
                        _id: {
                            $dateToString: {
                                format: "%Y-%m-%d",
                                date: "$createdAt",
                                timezone: "UTC",
                            },
                        },
                        count: { $sum: 1 },
                    },
                },
            ]),

            // Actual source distribution.
            ContactMessage.aggregate([
                {
                    $match: activeFilter,
                },
                {
                    $group: {
                        _id: {
                            $ifNull: ["$source", "Direct API"],
                        },
                        count: { $sum: 1 },
                    },
                },
                {
                    $sort: { count: -1 },
                },
                {
                    $limit: 10,
                },
            ]),
        ]);

        const dailyCounts = new Map(
            trendResults.map((item) => [item._id, item.count]),
        );

        const trend = Array.from({ length: 7 }, (_, index) => {
            const currentDate = new Date(currentStart);
            currentDate.setUTCDate(currentDate.getUTCDate() + index);

            const previousDate = new Date(currentDate);
            previousDate.setUTCDate(previousDate.getUTCDate() - 7);

            const currentKey = currentDate.toISOString().slice(0, 10);
            const previousKey = previousDate.toISOString().slice(0, 10);

            return {
                date: currentKey,
                label: new Intl.DateTimeFormat("en-US", {
                    weekday: "short",
                    timeZone: "UTC",
                }).format(currentDate),

                current: dailyCounts.get(currentKey) || 0,
                previous: dailyCounts.get(previousKey) || 0,
            };
        });

        const sources = sourceResults.map((item) => ({
            source: item._id || "Direct API",
            count: item.count,
            percentage:
                activeLeads > 0
                    ? Number(((item.count / activeLeads) * 100).toFixed(1))
                    : 0,
        }));

        const conversionRate =
            activeLeads > 0
                ? Number(((convertedLeads / activeLeads) * 100).toFixed(2))
                : 0;

        return res.status(200).json({
            success: true,
            data: {
                generatedAt: now,

                timezone: "UTC",

                period: {
                    currentStart,
                    previousStart,
                    end: tomorrow,
                },

                stats: {
                    totalLeads,
                    activeLeads,
                    newInquiries,
                    qualifiedLeads,
                    convertedLeads,
                    conversionRate,
                    archivedLeads,
                },

                trend,
                sources,
            },
        });
    } catch (error) {
        next(error);
    }
};
