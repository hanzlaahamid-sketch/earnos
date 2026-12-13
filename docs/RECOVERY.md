# If something goes wrong

## A new version broke the site
Open the Vercel dashboard, project `earnos`, Deployments. Pick the last good one and choose **Promote to Production**
(or **Instant Rollback**). Then fix the code; the next push deploys again.

## Online data is wrong or was lost
Supabase dashboard, Storage, bucket `earnos`:
- `hub.db` is the live data, stored compressed (gzip). The daily copies are not compressed, and either kind can be put back.
- `backups/hub-0.db` … `hub-6.db` are copies by weekday (0 is Sunday).

Download the copy you want and upload it as `hub.db`, replacing the current one. The site picks it up within a minute.
You can also keep your own copies: Settings, **Download a backup**. Uploaded pictures and videos live in `uploads/`
and are not inside the database file.

## The hourly job
GitHub, Actions, **hourly update**. A red run means the site did not answer; open `/api/health` to see the sources.
To stop it: the workflow's menu, **Disable workflow**.
