'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const buildActivity = require('../activity-data.js');

function makeCommit(overrides = {}) {
  const sha = overrides.sha ?? 'a'.repeat(40);
  return {
    sha,
    author: { login: 'Minjea31' },
    commit: {
      message: 'feat: initial commit\n\ndetails',
      committer: { date: '2026-03-01T12:00:00Z' },
    },
    repository: {
      name: 'portfolio',
      private: false,
      owner: { login: 'Minjea31' },
    },
    ...overrides,
  };
}

function makeRepo(overrides = {}) {
  return {
    name: 'portfolio',
    private: false,
    owner: { login: 'Minjea31' },
    created_at: '2026-02-01T09:00:00Z',
    ...overrides,
  };
}

test('exposes module.exports in Node and window.buildActivity in browser context', () => {
  assert.equal(typeof buildActivity, 'function');

  const source = fs.readFileSync(
    path.join(__dirname, '..', 'activity-data.js'),
    'utf8'
  );
  const sandbox = { window: {} };
  vm.runInNewContext(source, sandbox);
  assert.equal(typeof sandbox.window.buildActivity, 'function');
});

test('handles null, undefined, and malformed array items safely', () => {
  assert.deepEqual(buildActivity(), []);
  assert.deepEqual(buildActivity(null, null), []);
  assert.deepEqual(buildActivity('bad', 123), []);

  const result = buildActivity(
    [null, undefined, {}, { commit: null, repository: null }],
    [null, undefined, {}]
  );
  assert.deepEqual(result, []);
});

test('maps valid commits and repos with expected fields', () => {
  const sha = '0123456789abcdef0123456789abcdef01234567';
  const result = buildActivity(
    [
      makeCommit({
        sha,
        commit: {
          message: 'fix: handle edge case\r\nsecond line',
          committer: { date: '2026-03-02T10:00:00+09:00' },
        },
      }),
    ],
    [makeRepo({ created_at: '2026-03-01T00:00:00Z' })]
  );

  assert.deepEqual(result, [
    {
      date: '2026-03-02T10:00:00+09:00',
      repo: 'portfolio',
      sha,
      message: 'fix: handle edge case',
    },
    {
      date: '2026-03-01T00:00:00Z',
      repo: 'portfolio',
      sha: '',
      message: '저장소 생성',
    },
  ]);
});

test('filters by owner (case-insensitive), author on commits, and private strictly false', () => {
  const validCommit = makeCommit({
    sha: '1'.repeat(40),
    author: { login: 'minjea31' },
    repository: {
      name: 'ok-repo',
      private: false,
      owner: { login: 'MINJEA31' },
    },
  });
  const wrongOwnerCommit = makeCommit({
    sha: '2'.repeat(40),
    repository: {
      name: 'other',
      private: false,
      owner: { login: 'someone' },
    },
  });
  const wrongAuthorCommit = makeCommit({
    sha: '3'.repeat(40),
    author: { login: 'other' },
  });
  const missingAuthorCommit = makeCommit({
    sha: '4'.repeat(40),
    author: null,
  });
  const privateTrueCommit = makeCommit({
    sha: '5'.repeat(40),
    repository: {
      name: 'secret',
      private: true,
      owner: { login: 'Minjea31' },
    },
  });
  const privateMissingCommit = makeCommit({
    sha: '6'.repeat(40),
    repository: {
      name: 'missing-private',
      owner: { login: 'Minjea31' },
    },
  });

  const validRepo = makeRepo({
    name: 'ok-repo',
    private: false,
    owner: { login: 'minjea31' },
  });
  const privateStringRepo = makeRepo({
    name: 'bad-private',
    private: 'false',
  });
  const wrongOwnerRepo = makeRepo({
    name: 'other-repo',
    owner: { login: 'other' },
  });

  const result = buildActivity(
    [
      validCommit,
      wrongOwnerCommit,
      wrongAuthorCommit,
      missingAuthorCommit,
      privateTrueCommit,
      privateMissingCommit,
    ],
    [validRepo, privateStringRepo, wrongOwnerRepo]
  );

  assert.equal(result.length, 2);
  assert.equal(result[0].repo, 'ok-repo');
  assert.equal(result[0].sha, '1'.repeat(40));
  assert.equal(result[1].repo, 'ok-repo');
  assert.equal(result[1].sha, '');
});

test('validates repo name, timestamp, and sha', () => {
  const invalidCommits = [
    makeCommit({
      sha: 'a'.repeat(40),
      repository: { name: '.', private: false, owner: { login: 'Minjea31' } },
    }),
    makeCommit({
      sha: 'b'.repeat(40),
      repository: { name: '..', private: false, owner: { login: 'Minjea31' } },
    }),
    makeCommit({
      sha: 'c'.repeat(40),
      repository: { name: 'bad/name', private: false, owner: { login: 'Minjea31' } },
    }),
    makeCommit({
      sha: 'd'.repeat(40),
      repository: { name: '한글', private: false, owner: { login: 'Minjea31' } },
    }),
    makeCommit({ sha: 'short' }),
    makeCommit({ sha: 'z'.repeat(40) }),
    makeCommit({
      sha: 'e'.repeat(40),
      commit: { message: 'bad date', committer: { date: 'not-a-date' } },
    }),
    makeCommit({
      sha: 'f'.repeat(40),
      commit: { message: 'bad month', committer: { date: '2026-13-01T00:00:00Z' } },
    }),
  ];

  const validRepo = makeRepo({ name: 'valid_Repo-1.0' });
  const dotRepo = makeRepo({ name: '.' });
  const dotDotRepo = makeRepo({ name: '..' });
  const badDateRepo = makeRepo({ name: 'bad-date', created_at: '2026-02-01' });

  const result = buildActivity(invalidCommits, [
    validRepo,
    dotRepo,
    dotDotRepo,
    badDateRepo,
  ]);

  assert.deepEqual(result, [
    {
      date: '2026-02-01T09:00:00Z',
      repo: 'valid_Repo-1.0',
      sha: '',
      message: '저장소 생성',
    },
  ]);
});

test('deduplicates by repo+sha, sorts newest first, and limits to 30 items', () => {
  const commits = [];
  for (let i = 1; i <= 35; i++) {
    const day = String(i).padStart(2, '0');
    const hour = String(i % 24).padStart(2, '0');
    commits.push(
      makeCommit({
        sha: i.toString(16).padStart(40, '0'),
        commit: {
          message: `commit ${i}`,
          committer: {
            date: `2026-03-${i <= 31 ? day : '31'}T${hour}:00:00Z`,
          },
        },
      })
    );
  }

  // Duplicate commit (same repo + sha, different case in sha)
  commits.push(
    makeCommit({
      sha: '23'.padStart(40, '0').toUpperCase(),
      commit: {
        message: 'duplicate commit',
        committer: { date: '2026-04-01T00:00:00Z' },
      },
    })
  );

  // Duplicate repo creation
  const repos = [
    makeRepo({ created_at: '2026-01-01T00:00:00Z' }),
    makeRepo({ created_at: '2026-04-02T00:00:00Z' }),
  ];

  const result = buildActivity(commits, repos);

  assert.equal(result.length, 30);
  for (let i = 1; i < result.length; i++) {
    assert.ok(Date.parse(result[i - 1].date) >= Date.parse(result[i].date));
  }
  const duplicateRows = result.filter(
    (r) => r.sha.toLowerCase() === '23'.padStart(40, '0')
  );
  assert.equal(duplicateRows.length, 1);
});

test('omits profile and Pages activity while keeping similarly named projects', () => {
  const repos = ['Minjea31', 'MINJEA31.github.io', 'Minjea31-tools'].map(name => makeRepo({name}));
  const commits = repos.map(repository => makeCommit({repository}));
  assert.deepEqual(buildActivity(commits, repos).map(row => row.repo),
    ['Minjea31-tools', 'Minjea31-tools']);
});
