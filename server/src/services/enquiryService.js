import mongoose from 'mongoose';
import {
  CONTACTED_STATUSES,
  DELETABLE_ENQUIRY_STATUSES,
  DUPLICATE_WINDOW_MS,
  ENQUIRY_STATUSES,
} from '../constants/enquiry.js';
import { Enquiry } from '../models/Enquiry.js';
import { AppError } from '../utils/AppError.js';
import { logger } from '../utils/logger.js';
import { escapeRegex } from '../utils/slug.js';
import { validationErrorToAppError } from './imageUploads.js';

/** Dashboard dates (trend chart) follow the business's local day. */
export const BUSINESS_TIME_ZONE = 'Asia/Kolkata';
const TREND_DAYS = 14;
const RECENT_LIMIT = 5;
const DAY_MS = 24 * 60 * 60 * 1000;

const notFound = () => new AppError(404, 'Enquiry not found.');
const staleVersion = () =>
  new AppError(409, 'This enquiry was changed elsewhere (for example in another tab). Reload it and try again.');

function mapSaveError(err) {
  if (err instanceof mongoose.Error.VersionError) return staleVersion();
  if (err instanceof mongoose.Error.ValidationError) return validationErrorToAppError(err);
  return err;
}

/** The only fields a visitor's submission can set. Everything else uses model defaults. */
const PUBLIC_FIELDS = ['customerName', 'phone', 'email', 'service', 'location', 'message'];

/**
 * Saves a website enquiry. `input` is the VALIDATED body (createEnquirySchema).
 *
 * Returns { outcome }:
 *   'created'   - saved now,
 *   'duplicate' - an identical enquiry (same phone, service and message) was
 *                 saved in the last few minutes, e.g. a double-click or resubmit,
 *   'ignored'   - the honeypot was filled, so it is a bot; nothing is saved.
 * Database failures become a safe 503 (never a raw database error).
 */
export async function submitEnquiry(input) {
  if (input.website) return { outcome: 'ignored' };

  const fields = Object.fromEntries(PUBLIC_FIELDS.map((key) => [key, input[key]]));
  try {
    const duplicate = await Enquiry.exists({
      phone: fields.phone,
      service: fields.service,
      message: fields.message,
      createdAt: mongoose.trusted({ $gte: new Date(Date.now() - DUPLICATE_WINDOW_MS) }),
    });
    if (duplicate) return { outcome: 'duplicate' };

    await Enquiry.create(fields);
    return { outcome: 'created' };
  } catch (err) {
    if (err instanceof mongoose.Error.ValidationError) throw validationErrorToAppError(err);
    logger.error(`Enquiry could not be saved: ${err.stack ?? err}`);
    throw new AppError(
      503,
      'We could not save your enquiry right now. Please try again in a few minutes, or contact us on WhatsApp or by phone.',
    );
  }
}

/** Builds a Mongo filter field by field from VALIDATED query values only. */
export function buildEnquiryFilter({ search, status, service, from, to } = {}) {
  const filter = {};
  if (status) filter.status = status;
  if (service) filter.service = service;
  if (from || to) {
    const range = {};
    if (from) range.$gte = from;
    if (to) range.$lte = to;
    filter.createdAt = mongoose.trusted(range);
  }
  if (search) {
    const pattern = mongoose.trusted({ $regex: escapeRegex(search), $options: 'i' });
    const or = [{ customerName: pattern }, { email: pattern }];
    // Phones are stored as +91XXXXXXXXXX, so "98765 43210" or "98765-43210" should still match.
    const digits = search.replace(/\D/g, '');
    if (digits.length >= 3) or.push({ phone: mongoose.trusted({ $regex: escapeRegex(digits) }) });
    filter.$or = or;
  }
  return filter;
}

/** Paginated list. `sort` comes from sortSchema (allow-listed field). */
export async function listEnquiries({ filter, sort, page, limit, select }) {
  const [items, total] = await Promise.all([
    Enquiry.find(filter)
      .sort({ ...sort, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select(select)
      .lean(),
    Enquiry.countDocuments(filter),
  ]);
  return { items, pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } };
}

export async function getEnquiry(id) {
  const enquiry = await Enquiry.findById(id);
  if (!enquiry) throw notFound();
  return enquiry;
}

/** Loads, checks the version (if given), applies a change and saves with optimistic concurrency. */
async function saveChange(id, version, apply) {
  const enquiry = await getEnquiry(id);
  if (version !== undefined && enquiry.__v !== version) throw staleVersion();
  apply(enquiry);
  try {
    return await enquiry.save();
  } catch (err) {
    throw mapSaveError(err);
  }
}

/** Any status can move to any other (e.g. reopening a closed enquiry). Records the first contact. */
export const setEnquiryStatus = (id, status, version) =>
  saveChange(id, version, (enquiry) => {
    enquiry.status = status;
    if (CONTACTED_STATUSES.includes(status) && !enquiry.contactedAt) enquiry.contactedAt = new Date();
  });

export const setEnquiryNotes = (id, adminNotes, version) =>
  saveChange(id, version, (enquiry) => {
    enquiry.adminNotes = adminNotes;
  });

/**
 * Deletes an enquiry, but only while it is "new" (e.g. spam) or "closed".
 * The status check and the delete happen in ONE database operation, so an
 * enquiry that is reopened at the same moment is never deleted.
 */
export async function deleteEnquiry(id) {
  const deleted = await Enquiry.findOneAndDelete({
    _id: id,
    status: mongoose.trusted({ $in: DELETABLE_ENQUIRY_STATUSES }),
  });
  if (deleted) return deleted;
  if (!(await Enquiry.exists({ _id: id }))) throw notFound();
  throw new AppError(
    409,
    'Only new or closed enquiries can be deleted. Close this enquiry first if you are sure you want to remove it.',
  );
}

/** "YYYY-MM-DD" of a date in the business time zone. */
const localDay = (date) => new Intl.DateTimeFormat('en-CA', { timeZone: BUSINESS_TIME_ZONE }).format(date);

/**
 * Dashboard statistics in ONE aggregation: counts per status, the latest
 * enquiries and daily counts for the last 14 days (business time zone).
 */
export async function getEnquiryStats(now = new Date()) {
  // India has no daylight saving, so local midnight is a fixed offset.
  const today = new Date(`${localDay(now)}T00:00:00+05:30`);
  const since = new Date(today.getTime() - (TREND_DAYS - 1) * DAY_MS);

  const [result] = await Enquiry.aggregate([
    {
      $facet: {
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        recent: [
          { $sort: { createdAt: -1, _id: -1 } },
          { $limit: RECENT_LIMIT },
          { $project: { customerName: 1, service: 1, location: 1, status: 1, createdAt: 1 } },
        ],
        trend: [
          { $match: { createdAt: { $gte: since } } },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: BUSINESS_TIME_ZONE } },
              count: { $sum: 1 },
            },
          },
        ],
      },
    },
  ]);

  const byStatus = Object.fromEntries(ENQUIRY_STATUSES.map((status) => [status, 0]));
  for (const { _id, count } of result.byStatus) if (_id in byStatus) byStatus[_id] = count;
  const total = Object.values(byStatus).reduce((sum, count) => sum + count, 0);

  const perDay = new Map(result.trend.map(({ _id, count }) => [_id, count]));
  const trend = Array.from({ length: TREND_DAYS }, (_, i) => {
    const date = localDay(new Date(since.getTime() + i * DAY_MS));
    return { date, count: perDay.get(date) ?? 0 };
  });

  const recent = result.recent.map((e) => ({
    id: String(e._id),
    customerName: e.customerName,
    service: e.service,
    location: e.location,
    status: e.status,
    createdAt: e.createdAt,
  }));

  return { total, byStatus, recent, trend };
}
