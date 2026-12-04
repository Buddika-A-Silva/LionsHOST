'use strict';
/**
 * Content store. Production: the GitHub repository itself (free, versioned, every save
 * is a commit that triggers the Static Web Apps redeploy).
 * Local development (no GITHUB_TOKEN): writes straight to the files on disk.
 */
const fs = require('fs/promises');
const path = require('path');

const CONTENT_ROOT = () => (process.env.CONTENT_ROOT || 'src').replace(/^\/+|\/+$/g, '');
const CONTENT_FILE = () => `${CONTENT_ROOT()}/data/content.json`;

function useGitHub() {
  return Boolean(process.env.GITHUB_TOKEN && process.env.GITHUB_REPO);
}

function localPath(repoPath) {
  const base = process.env.LOCAL_REPO_DIR || path.resolve(__dirname, '../../..');
  return path.join(base, repoPath);
}

async function gh(method, repoPath, body) {
  const branch = process.env.GITHUB_BRANCH || 'main';
  const url =
    `https://api.github.com/repos/${process.env.GITHUB_REPO}/contents/${encodeURI(repoPath)}` +
    (method === 'GET' ? `?ref=${encodeURIComponent(branch)}` : '');
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'lions-colombo-host-cms',
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify({ ...body, branch }) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* ignore */ }
  if (!res.ok) {
    const err = new Error((json && json.message) || `GitHub API ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return json;
}

async function readContent() {
  if (useGitHub()) {
    const file = await gh('GET', CONTENT_FILE());
    const content = JSON.parse(Buffer.from(file.content, 'base64').toString('utf8'));
    return { content, sha: file.sha };
  }
  const raw = await fs.readFile(localPath(CONTENT_FILE()), 'utf8');
  return { content: JSON.parse(raw), sha: 'local' };
}

async function writeContent(content, sha, who) {
  const json = JSON.stringify(content, null, 2) + '\n';
  if (useGitHub()) {
    const result = await gh('PUT', CONTENT_FILE(), {
      message: `Website content updated by ${who}`,
      content: Buffer.from(json, 'utf8').toString('base64'),
      sha,
    });
    return { sha: result.content.sha, commit: result.commit && result.commit.html_url };
  }
  await fs.writeFile(localPath(CONTENT_FILE()), json, 'utf8');
  return { sha: 'local' };
}

/** Saves an image; returns the public URL path (e.g. /images/uploads/x.jpg). */
async function writeImage(fileName, buffer, who) {
  const repoPath = `${CONTENT_ROOT()}/images/uploads/${fileName}`;
  if (useGitHub()) {
    await gh('PUT', repoPath, {
      // [skip ci]: no redeploy for the image alone; the next "Publish" commit deploys it.
      message: `Upload image ${fileName} by ${who} [skip ci]`,
      content: buffer.toString('base64'),
    });
  } else {
    await fs.mkdir(path.dirname(localPath(repoPath)), { recursive: true });
    await fs.writeFile(localPath(repoPath), buffer);
  }
  return `/images/uploads/${fileName}`;
}

module.exports = { readContent, writeContent, writeImage, useGitHub };
