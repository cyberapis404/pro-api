# Cyber GitHub Public Media API

Read-only media API for Vercel. It reads files from a **public GitHub repository**. No GitHub token and no Vercel Environment Variables are required. Set the repository details once in `config.js` before deploying.

## 1. Configure GitHub repository

Open `config.js` and replace the example values:

```js
module.exports = {
  owner: "YOUR_GITHUB_USERNAME",
  repo: "YOUR_REPOSITORY_NAME",
  branch: "main"
};
```

The repository must be Public. `owner` is your GitHub username or organization, `repo` is the exact repository name, and `branch` is the branch containing the media folders.

## 2. Add media files

Create this folder structure in the same GitHub repository:

```text
media/
  video/
  audio/
  image/
  text/
```

Supported formats:
- Video: mp4, webm, mov, m4v
- Audio: mp3, m4a, wav, ogg, aac, flac
- Image: jpg, jpeg, png, gif, webp, avif
- Text: txt, json, md, csv

Keep the repository Public. Anyone can view and download its contents.

## 3. Deploy to Vercel

1. Upload/push the complete project folder to GitHub.
2. Import that project into Vercel.
3. Deploy it. No Environment Variables are needed.
4. After deployment, open `/health` to check the GitHub connection.

## 4. API endpoints

Assume base URL `https://YOUR-PROJECT.vercel.app`.

| Endpoint | Result |
|---|---|
| `GET /` | API overview |
| `GET /health` | GitHub connection and file count |
| `GET /info` | Counts by media type |
| `GET /video` | One random video |
| `GET /video/all` | All video metadata and URLs |
| `GET /audio` | One random audio |
| `GET /audio/all` | All audio metadata and URLs |
| `GET /image` | One random image |
| `GET /image/all` | All image metadata and URLs |
| `GET /text` | One random text item |
| `GET /text/all` | All text metadata and read URLs |
| `GET /text/read/quotes.txt` | Read a text file |
| `GET /file/video/sample.mp4` | Redirect to public video file |
| `GET /file/audio/sample.mp3` | Redirect to public audio file |
| `GET /file/image/sample.jpg` | Redirect to public image file |
| `GET /search?q=sample` | Search file names and paths |

## 5. Important limits

- The API is read-only. Add, edit or delete media by changing files in GitHub.
- A public repository means its files are visible and downloadable by anyone. Do not store private or sensitive files.
- Unauthenticated GitHub API requests have a rate limit (commonly 60 requests/hour per IP). The API caches the file list for 60 seconds per server instance.
- GitHub and Vercel impose file-size, bandwidth and runtime limits. GitHub is not designed as a high-traffic video CDN; very large media files may not work reliably.
- New commits may take up to about a minute to appear because of the cache.
