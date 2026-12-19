(function (root) {
  'use strict';

  var TARGET_OWNER = 'minjea31';
  var EXCLUDED_REPOS = new Set([TARGET_OWNER, TARGET_OWNER + '.github.io']);
  var REPO_NAME_RE = /^[A-Za-z0-9._-]+$/;
  var SHA_RE = /^[0-9a-fA-F]{40}$/;
  var ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})$/;
  var MAX_ITEMS = 30;

  function isTargetOwner(owner) {
    return Boolean(
      owner &&
      typeof owner.login === 'string' &&
      owner.login.toLowerCase() === TARGET_OWNER
    );
  }

  function isValidRepoName(name) {
    return (
      typeof name === 'string' &&
      name !== '.' &&
      name !== '..' &&
      REPO_NAME_RE.test(name) &&
      !EXCLUDED_REPOS.has(name.toLowerCase())
    );
  }

  function parseTimestamp(date) {
    if (typeof date !== 'string' || !ISO_DATE_RE.test(date)) {
      return NaN;
    }
    return Date.parse(date);
  }

  function firstLine(message) {
    if (typeof message !== 'string') {
      return '';
    }
    return message.split(/\r?\n/, 1)[0];
  }

  function buildActivity(commits, repos) {
    var commitList = Array.isArray(commits) ? commits : [];
    var repoList = Array.isArray(repos) ? repos : [];
    var seen = new Set();
    var entries = [];

    for (var i = 0; i < commitList.length; i++) {
      var item = commitList[i];
      if (!item || typeof item !== 'object') continue;

      var repository = item.repository;
      if (!repository || typeof repository !== 'object') continue;
      if (repository.private !== false) continue;
      if (!isTargetOwner(repository.owner)) continue;
      if (!isTargetOwner(item.author)) continue;

      var repoName = repository.name;
      if (!isValidRepoName(repoName)) continue;

      var sha = item.sha;
      if (typeof sha !== 'string' || !SHA_RE.test(sha)) continue;

      var commit = item.commit;
      var date = commit && commit.committer ? commit.committer.date : null;
      var ts = parseTimestamp(date);
      if (!Number.isFinite(ts)) continue;

      var key = repoName + '\0' + sha.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);

      entries.push({
        ts: ts,
        row: {
          date: date,
          repo: repoName,
          sha: sha,
          message: firstLine(commit.message)
        }
      });
    }

    for (var j = 0; j < repoList.length; j++) {
      var repo = repoList[j];
      if (!repo || typeof repo !== 'object') continue;
      if (repo.private !== false) continue;
      if (!isTargetOwner(repo.owner)) continue;

      var name = repo.name;
      if (!isValidRepoName(name)) continue;

      var createdAt = repo.created_at;
      var repoTs = parseTimestamp(createdAt);
      if (!Number.isFinite(repoTs)) continue;

      var repoKey = name + '\0';
      if (seen.has(repoKey)) continue;
      seen.add(repoKey);

      entries.push({
        ts: repoTs,
        row: {
          date: createdAt,
          repo: name,
          sha: '',
          message: '저장소 생성'
        }
      });
    }

    entries.sort(function (a, b) {
      return b.ts - a.ts;
    });

    var limit = Math.min(entries.length, MAX_ITEMS);
    var result = new Array(limit);
    for (var k = 0; k < limit; k++) {
      result[k] = entries[k].row;
    }
    return result;
  }

  if (typeof window !== 'undefined') {
    window.buildActivity = buildActivity;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = buildActivity;
  }
})(this);
