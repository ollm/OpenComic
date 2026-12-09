import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import opdsAuth from '../../opds/auth.mjs';

function withStorage(fn: () => Promise<void>)
{
	return async function() {
		const prevStorage = (globalThis as Record<string, unknown>).storage;
		(globalThis as Record<string, unknown>).storage = {
			safe: {
				decrypt(value: string)
				{
					return Promise.resolve(value);
				},
			},
		};

		try
		{
			await fn();
		}
		finally
		{
			if(prevStorage === undefined)
				delete (globalThis as Record<string, unknown>).storage;
			else
				(globalThis as Record<string, unknown>).storage = prevStorage;
		}
	};
}

describe('opds auth', function() {

	it('keeps the first qop token when Digest lists multiple qop values', withStorage(async function() {

		const client = new opdsAuth.OpdsAuth({
			auth: 'Digest realm="OPDS", nonce="abc123", qop="auth,auth-int", algorithm=MD5',
			user: 'reader',
			pass: 'secret',
		});

		const headers = await client.headers('https://example.com/opds/v1.2') as {Authorization: string};
		assert.match(headers.Authorization, /\bqop=auth,/);

		const cnonce = headers.Authorization.match(/cnonce="([^"]+)"/)?.[1];
		const nc = headers.Authorization.match(/nc=([0-9a-f]{8})/)?.[1];
		const response = headers.Authorization.match(/response="([^"]+)"/)?.[1];
		assert.ok(cnonce && nc && response);

		const ha1 = crypto.hash('md5', 'reader:OPDS:secret', 'hex');
		const ha2 = crypto.hash('md5', 'GET:/opds/v1.2', 'hex');
		const expected = crypto.hash('md5', `${ha1}:abc123:${nc}:${cnonce}:auth:${ha2}`, 'hex');
		assert.strictEqual(response, expected);

	}));

	it('parses case-insensitive and unspaced comma-separated Digest parameters', withStorage(async function() {

		const client = new opdsAuth.OpdsAuth({
			auth: 'Digest Realm="Library",Nonce="xyz789",QOP="auth",Algorithm=SHA-256',
			user: 'alice',
			pass: 'pw',
		});

		const headers = await client.headers('https://example.com/catalog') as {Authorization: string};
		assert.match(headers.Authorization, /realm="Library"/);
		assert.match(headers.Authorization, /nonce="xyz789"/);
		assert.match(headers.Authorization, /\bqop=auth,/);
		assert.match(headers.Authorization, /algorithm=SHA-256/);

	}));

});
