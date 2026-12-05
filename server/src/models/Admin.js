import mongoose from 'mongoose';

const adminSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    passwordHash: {
      type: String,
      required: true,
      // Never returned by queries unless explicitly requested with .select('+passwordHash').
      select: false,
    },
    /**
     * Database-level guarantee that only ONE admin document can ever exist:
     * every admin has singleton=true and the field has a unique index, so a
     * second insert fails with a duplicate-key error.
     */
    singleton: {
      type: Boolean,
      default: true,
      immutable: true,
      unique: true,
      select: false,
    },
    lastLoginAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform: (_doc, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.passwordHash;
        delete ret.singleton;
        return ret;
      },
    },
  },
);

export const Admin = mongoose.models.Admin ?? mongoose.model('Admin', adminSchema);
