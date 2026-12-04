
import mongoose from "mongoose";

const leadNoteSchema = new mongoose.Schema(
  {
    body: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 2000,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    },

    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
  },
);

const contactMessageSchema = new mongoose.Schema(
  {
    // Contact form fields
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },

    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
      match: /^\+?[1-9]\d{7,14}$/,
    },

    message: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 3000,
    },

    // Optional enquiry information
    organisationType: {
      type: String,
      trim: true,
      maxlength: 100,
      default: null,
    },

    enquiryType: {
      type: String,
      trim: true,
      maxlength: 100,
      default: null,
    },

    // Website attribution, assigned by backend
    source: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "Direct API",
    },

    sourceOrigin: {
      type: String,
      trim: true,
      maxlength: 255,
      default: null,
    },

    // CRM management fields
    status: {
      type: String,
      enum: ["New", "Contacted", "Qualified", "Converted", "Lost"],
      default: "New",
    },

    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      default: null,
    },

    notes: {
      type: [leadNoteSchema],
      default: [],
    },

    followUpAt: {
      type: Date,
      default: null,
    },

    isArchived: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    strict: "throw",
    collection: "contact_submissions",
  },
);

// Database indexes
contactMessageSchema.index({ isArchived: 1, createdAt: -1 });

contactMessageSchema.index({
  isArchived: 1,
  status: 1,
  createdAt: -1,
});

const ContactMessage = mongoose.model(
  "ContactMessage",
  contactMessageSchema,
);

export default ContactMessage;
