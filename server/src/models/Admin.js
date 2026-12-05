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
    /**
     * Session generation counter. Every issued JWT carries the value current at
     * login (`tv` claim); requireAdmin rejects tokens whose `tv` no longer
     * matches. Incrementing it (logout, password reset) revokes every token
     * issued before. Admins created before this field existed have no value
     * stored: Mongoose applies the default (0) when the document is loaded, and
     * `$inc` on a missing field starts from 0, so no migration is required.
     */
    tokenVersion: {
      type: Number,
      default: 0,
      min: 0,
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
        delete ret.tokenVersion;
        return ret;
      },
    },
  },
);

export const Admin = mongoose.models.Admin ?? mongoose.model('Admin', adminSchema);
