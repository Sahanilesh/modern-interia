import { Router } from 'express';
import { createEnquiry } from '../controllers/enquiryController.js';
import { enquiryLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';
import { createEnquirySchema } from '../validation/enquirySchemas.js';

/**
 * Public enquiry endpoint: create only. There is deliberately no public GET:
 * enquiries contain customer details and are only readable under /api/admin.
 * The JSON body is already capped at 10 KB in app.js, and verifyOrigin rejects
 * browser submissions from other websites.
 */
const router = Router();

router.post('/', enquiryLimiter, validate({ body: createEnquirySchema }), createEnquiry);

export default router;
