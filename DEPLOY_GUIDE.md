# MeetLite: take it to your computer and deploy

## Use it on your computer

1. Download `MeetLite_Complete_Project.zip` from this chat.
2. In File Explorer, right-click it and choose **Extract All**. Choose a folder you can find again, such as `Documents\MeetLite`.
3. Install Node.js 20 or later and MongoDB Community Server, or create a MongoDB Atlas database.
4. Open `backend\.env.example`, save a copy beside it named `.env`, then set `MONGO_URI`, `JWT_SECRET`, and `JWT_REFRESH_SECRET`. For local MongoDB, the connection string can be `mongodb://127.0.0.1:27017/MeetLiteDB`.
5. Double-click `start.bat`. On first run it opens separate API and frontend windows. Open `http://localhost:5173`.

`start.bat` can install packages if they are missing. The ZIP already includes the current Windows dependencies, but keeping `package-lock.json` lets npm restore them if needed.

## Deploy with Render

This repository includes a Render Blueprint that creates a Node API and a static React site. Render Blueprints are connected to a Git repository, so the extracted `meetlife` folder needs to be in a private GitHub repository first. Render's docs describe the Blueprint flow: push `render.yaml`, choose **New → Blueprint**, connect that repository, review the resources, then deploy. See [Render Blueprints](https://render.com/docs/infrastructure-as-code) and the [Blueprint YAML reference](https://render.com/docs/blueprint-spec).

1. Create a **private** GitHub repository.
2. Put the *contents* of the extracted `meetlife` folder at the repository root. The root should contain `render.yaml`, `backend/`, and `frontend/`.
3. Commit and push the repository. `node_modules/`, `dist/`, and `.env` are ignored by `.gitignore`.
4. In Render, choose **New → Blueprint**, connect the repository, and review the API and static-site services.
5. When asked for `MONGO_URI`, paste your MongoDB Atlas connection string. Create a database user with a strong password first. Add the Render backend's outbound access to the Atlas project's IP access list. Keep that list as narrow as the hosting plan allows; MongoDB recommends allowing only the smallest required address ranges.
6. Render generates the JWT secrets from the Blueprint. Keep `OPENAI_API_KEY`, `RESEND_API_KEY`, `MAIL_FROM`, and TURN credentials empty unless you have configured those services. Never put a server API key in a `VITE_` variable.
7. Deploy. Open the static site's URL from Render. If Render assigned URLs different from `meetlite-web.onrender.com` or `meetlite-api.onrender.com`, update `FRONTEND_URL` on the API and `VITE_API_URL` on the static site to the actual URLs, then redeploy both.

Render's API setup and environment-variable instructions are in [Deploy a Node Express App](https://render.com/docs/deploy-node-express-app) and [Environment Variables and Secrets](https://render.com/docs/configure-environment-variables). MongoDB's Atlas IP access list guidance is in [Atlas Network Security](https://www.mongodb.com/docs/atlas/architecture/current/network-security/).

## Optional services

- **AI agenda and summaries:** set `OPENAI_API_KEY` on the API service. Without it, the app supplies a built-in agenda template and transcript outline.
- **Password reset emails:** set `RESEND_API_KEY` and a verified `MAIL_FROM` sender on the API service.
- **WebRTC relay:** configure `TURN_URL`, `TURN_USERNAME`, and `TURN_CREDENTIAL` from a TURN provider. STUN works on many networks; restrictive networks may require TURN.

Do not share your MongoDB URI, JWT secrets, email API key, or TURN credentials in chat or commit them to GitHub.
