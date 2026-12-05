import assert from 'node:assert/strict';
import { before, describe, it } from 'node:test';
import express from 'express';
import request from 'supertest';
import { z } from 'zod';

/**
 * Unit tests for the reusable validation middleware and shared schemas.
 * Uses a tiny standalone Express app (no database) with the real error handler.
 */
let app;

before(async () => {
  process.env.NODE_ENV = 'test';
  const { validate } = await import('../src/middleware/validate.js');
  const { errorHandler } = await import('../src/middleware/errorHandler.js');
  const { idParamsSchema, paginationShape, queryBooleanSchema, searchTextSchema, sortSchema } = await import(
    '../src/validation/common.js'
  );

  const bodySchema = z
    .object({
      title: z.string({ error: 'Title is required.' }).trim().min(1, 'Title is required.').max(120),
      featured: z.boolean().default(false),
    })
    .strict();

  const listQuerySchema = z
    .object({
      ...paginationShape({ defaultLimit: 10, maxLimit: 50 }),
      sort: sortSchema(['createdAt', 'title'], '-createdAt'),
      search: searchTextSchema.optional(),
      featured: queryBooleanSchema.optional(),
    })
    .strict();

  app = express();
  app.use(express.json());
  app.get('/items', validate({ query: listQuerySchema }), (req, res) => res.json(req.validated.query));
  app.get('/items/:id', validate({ params: idParamsSchema }), (req, res) => res.json(req.params));
  app.post('/items/:id', validate({ params: idParamsSchema, body: bodySchema }), (req, res) =>
    res.json({ params: req.params, body: req.body }),
  );
  app.use(errorHandler);
});

const VALID_ID = '64b7f0c2a1b2c3d4e5f60718';

describe('validate() middleware', () => {
  it('applies defaults and coercion to query parameters', async () => {
    const res = await request(app).get('/items').expect(200);
    assert.deepEqual(res.body, { page: 1, limit: 10, sort: { createdAt: -1 } });

    const custom = await request(app).get('/items?page=3&limit=25&sort=title&search=%20sofa%20&featured=false').expect(200);
    assert.deepEqual(custom.body, { page: 3, limit: 25, sort: { title: 1 }, search: 'sofa', featured: false });
  });

  it('rejects out-of-range pagination', async () => {
    const res = await request(app).get('/items?page=0&limit=500').expect(400);
    assert.equal(res.body.message, 'Please correct the highlighted fields.');
    assert.equal(res.body.details['query.page'], 'Page must be at least 1.');
    assert.equal(res.body.details['query.limit'], 'Limit must be at most 50.');
  });

  it('rejects sorting by fields outside the allow-list', async () => {
    const res = await request(app).get('/items?sort=passwordHash').expect(400);
    assert.match(res.body.details['query.sort'], /Sort must be one of: createdAt, title/);
  });

  it('rejects unknown query keys instead of passing them to a database filter', async () => {
    const res = await request(app).get('/items?email[$ne]=x&role=admin').expect(400);
    assert.ok(res.body.details['query._root'] || res.body.details['query']);
  });

  it('rejects an invalid ObjectId route parameter', async () => {
    const res = await request(app).get('/items/not-an-id').expect(400);
    assert.equal(res.body.details['params.id'], 'Invalid id.');
    await request(app).get(`/items/${VALID_ID}`).expect(200);
  });

  it('validates bodies, trims strings, applies defaults and returns parsed values', async () => {
    const res = await request(app).post(`/items/${VALID_ID}`).send({ title: '  Living room  ' }).expect(200);
    assert.deepEqual(res.body, { params: { id: VALID_ID }, body: { title: 'Living room', featured: false } });
  });

  it('reports every invalid field at once, keyed by field name', async () => {
    const res = await request(app).post('/items/bad-id').send({ title: '   ', featured: 'yes' }).expect(400);
    assert.equal(res.body.details.title, 'Title is required.');
    assert.ok(res.body.details.featured);
    assert.equal(res.body.details['params.id'], 'Invalid id.');
  });

  it('rejects unknown body keys on strict schemas (no mass assignment)', async () => {
    const res = await request(app).post(`/items/${VALID_ID}`).send({ title: 'Ok', isAdmin: true }).expect(400);
    assert.ok(res.body.details._root);
  });

  it('rejects operator objects where a string is expected', async () => {
    const res = await request(app).post(`/items/${VALID_ID}`).send({ title: { $gt: '' } }).expect(400);
    assert.equal(res.body.details.title, 'Title is required.');
  });

  it('treats a missing JSON body as an empty object', async () => {
    const res = await request(app).post(`/items/${VALID_ID}`).expect(400);
    assert.equal(res.body.details.title, 'Title is required.');
  });
});
