import test from 'node:test';
import assert from 'node:assert/strict';

process.env.JWT_SECRET = 'test-secret-for-unit-tests';

import User from '../models/User';
import { protect } from '../middleware/authMiddleware';
import type { ProtectRequest } from '../middleware/authMiddleware';
import { signToken, verifyToken } from '../utils/token';
import jwt from 'jsonwebtoken';

const fakeRes = () => {
    const res = {
        statusCode: 200,
        body: undefined as unknown,
        sent: 0,
        status: (code: number) => { res.statusCode = code; return res; },
        json: (body: unknown) => { res.body = body; res.sent += 1; return res; },
    };
    return res;
};

const run = async (authorization?: string) => {
    const res = fakeRes();
    let nextCalled = false;
    const req: ProtectRequest = { headers: authorization ? { authorization } : {} };
    await protect(req, res, () => { nextCalled = true; });
    return { req, res, nextCalled };
};

void test('tokens round trip and reject tampering', () => {
    const token = signToken('abc123');
    assert.equal(verifyToken(token), 'abc123');
    assert.equal(verifyToken(token + 'x'), null);
    assert.equal(verifyToken(jwt.sign({ id: 'abc123' }, 'another-secret')), null);
    assert.equal(verifyToken(jwt.sign({ id: 'abc123' }, process.env.JWT_SECRET!, { expiresIn: -10 })), null);
});

void test('protect answers 401 exactly once when there is no usable token', async () => {
    for (const header of [undefined, 'Bearer', 'Bearer ', 'Basic abc', 'Bearer not.a.jwt']) {
        const { res, nextCalled } = await run(header);
        assert.equal(res.statusCode, 401, `header: ${header}`);
        assert.equal(res.sent, 1, `header: ${header}`);
        assert.equal(nextCalled, false);
    }
});

void test('protect rejects a valid token whose user was deleted', async () => {
    const original = User.findById;
    Reflect.set(User, 'findById', () => ({ select: async () => null }));
    try {
        const { res, nextCalled } = await run(`Bearer ${signToken('64b7f0f2a1b2c3d4e5f60718')}`);
        assert.equal(res.statusCode, 401);
        assert.equal(nextCalled, false);
    } finally {
        Reflect.set(User, 'findById', original);
    }
});

void test('protect attaches the user and calls next for a valid token', async () => {
    const original = User.findById;
    const user = { _id: 'u1', name: 'Test' };
    Reflect.set(User, 'findById', () => ({ select: async () => user }));
    try {
        const { req, res, nextCalled } = await run(`Bearer ${signToken('64b7f0f2a1b2c3d4e5f60718')}`);
        assert.equal(nextCalled, true);
        assert.equal(req.user, user);
        assert.equal(res.sent, 0);
    } finally {
        Reflect.set(User, 'findById', original);
    }
});
