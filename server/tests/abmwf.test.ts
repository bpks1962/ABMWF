import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../server';
import {
  formatDateDDMMYYYY,
  formatINR,
  isValidIndianPhone,
  normalizeIndianPhone,
} from '../utils/format';

test('Health check reports ABMWF API', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.match(res.body.message, /ABMWF/);
});

test('Protected endpoints reject unauthenticated requests with 401', async () => {
  const endpoints = [
    '/api/districts',
    '/api/municipalities',
    '/api/dashboard/stats',
    '/api/records',
    '/api/export/excel',
    '/api/export/pdf',
    '/api/auth/me',
  ];

  for (const endpoint of endpoints) {
    const res = await request(app).get(endpoint);
    assert.equal(res.status, 401, `Expected 401 for ${endpoint}`);
    assert.equal(res.body.success, false);
  }
});

test('Unknown API route returns 404', async () => {
  const res = await request(app).get('/api/non-existent-route');
  assert.equal(res.status, 404);
  assert.equal(res.body.success, false);
});

test('Indian phone validation and normalization', () => {
  assert.equal(normalizeIndianPhone('9876543210'), '+919876543210');
  assert.equal(normalizeIndianPhone('+91 98765-43210'), '+919876543210');
  assert.equal(normalizeIndianPhone('919876543210'), '+919876543210');
  assert.equal(normalizeIndianPhone(''), null);
  assert.equal(isValidIndianPhone('9876543210'), true);
  assert.equal(isValidIndianPhone('+91 98765 43210'), true);
  assert.equal(isValidIndianPhone(''), true);
  assert.equal(isValidIndianPhone('12345'), false);
  assert.equal(isValidIndianPhone('5123456789'), false);
});

test('Date DD-MM-YYYY and INR formatting', () => {
  assert.equal(formatDateDDMMYYYY('2026-12-21'), '21-12-2026');
  assert.equal(formatDateDDMMYYYY(null), '-');
  assert.equal(formatINR(125000), '₹1,25,000.00');
  assert.equal(formatINR(0), '₹0.00');
});
