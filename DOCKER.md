# Running PicBrowse in Docker on Windows

This guide assumes you have never used Docker. It takes about 30 minutes,
most of it waiting for installs and one restart.

## What Docker does here

Docker runs PicBrowse inside a **container**: a small, self-contained Linux
environment with its own copy of Node.js, sharp and ffmpeg. You don't need
Node.js installed on Windows, and nothing PicBrowse needs can clash with
other software on the PC.

| Term | Meaning |
|---|---|
| **Image** | The packaged app, built from `Dockerfile`. Like an installer. |
| **Container** | A running copy of the image. Like the installed, running program. |
| **Volume** | Storage that survives when the container is replaced. Used for thumbnails. |
| **Bind mount** | A folder on Windows made visible inside the container. Used for your photos (read-only). |
| **Docker Compose** | Reads `docker-compose.yml` so one command builds and starts everything. |

The files involved:

| File | Purpose |
|---|---|
| `Dockerfile` | How to build the image |
| `docker-compose.yml` | How to run it: port, photo folder, thumbnail storage, auto-restart |
| `.env` | Your settings: photo folder and port. Not uploaded to GitHub. |
| `.dockerignore` | Files left out of the image (e.g. your Windows `node_modules`) |

## 1. Check the PC is ready

- **Windows 10 22H2 or Windows 11**, 64-bit, Home or Pro.
- **8 GB of RAM** or more.
- **Hardware virtualization turned on.** Open Task Manager → Performance → CPU
  and look for "Virtualization: Enabled". If it says Disabled, turn on
  Intel VT-x or AMD-V (sometimes called SVM) in the PC's BIOS/UEFI settings.

## 2. Install WSL 2

Docker Desktop runs Linux containers using the Windows Subsystem for Linux.

1. Right-click Start → **Terminal (Admin)** (or PowerShell as administrator).
2. Run:

   ```powershell
   wsl --install --no-distribution
   ```

3. **Restart the PC** when it finishes.
4. In a normal PowerShell window, check it worked:

   ```powershell
   wsl --version
   ```

   It should print a WSL version. If WSL was already installed, run
   `wsl --update` to bring it up to date.

## 3. Install Docker Desktop

1. Download **Docker Desktop for Windows (AMD64)** from
   <https://docs.docker.com/desktop/setup/install/windows-install/>,
   or in PowerShell:

   ```powershell
   winget install Docker.DockerDesktop
   ```

2. Run the installer and accept the defaults. Keep **Use WSL 2** selected.
3. Start **Docker Desktop** from the Start menu. Accept the terms. You can
   skip signing in to a Docker account; it isn't needed.
4. Wait until the bottom-left of the Docker Desktop window shows
   **Engine running**.
5. Check it from PowerShell:

   ```powershell
   docker version
   docker compose version
   ```

   Both should print version details without errors.

Docker Desktop is free for personal use.

## 4. Configure PicBrowse

1. Open PowerShell in the project folder:

   ```powershell
   cd C:\Git\PicBrowse
   ```

2. Create your settings file (skip if `.env` already exists):

   ```powershell
   Copy-Item .env.example .env
   notepad .env
   ```

3. Set `PHOTOS_DIR` to your photo folder, **with forward slashes**:

   ```
   PHOTOS_DIR=D:/Photography/Personal/Output
   PICBROWSE_PORT=5000
   PICBROWSE_RECENT_DAYS=7
   ```

   `PICBROWSE_RECENT_DAYS` is how many days a newly added folder stays under
   **Recently added** on the home page. `0` turns that section off.

## 5. Build and start the container

Stop any copy started with `npm start` first (Ctrl+C in its window), because
both use port 5000. Then:

```powershell
docker compose up -d --build
```

- `--build` builds the image from the `Dockerfile`. The first build downloads
  Node.js, sharp and ffmpeg and takes a few minutes. Later builds are faster.
- `-d` runs it in the background, so you can close the window.

The first time a container uses your D: drive, Windows or Docker Desktop may
ask to allow file sharing. Allow it.

Open <http://localhost:5000/> in a browser. You should see your folders.

## 6. Let other devices connect

1. Find this PC's address:

   ```powershell
   ipconfig
   ```

   Look for **IPv4 Address** under your Wi-Fi or Ethernet adapter, for
   example `192.168.1.20`.

2. Allow the port through the Windows firewall, on private networks only.
   In **PowerShell as administrator**:

   ```powershell
   New-NetFirewallRule -DisplayName "PicBrowse" -Direction Inbound -Protocol TCP -LocalPort 5000 -Action Allow -Profile Private
   ```

   Skip this if you already added it for the `npm start` version on port 5000.
   A rule for an older port (such as 8080) doesn't cover 5000.

3. Make sure your home network is set to **Private**: Settings → Network &
   internet → your connection → Network profile type → **Private network**.

4. On a phone or other PC, open `http://192.168.1.20:5000/` (your address).

Ignore the "Other devices" address printed in the container log. It is the
container's internal address and won't work from other devices.

Never set up port forwarding for this port on your router. PicBrowse has no
login and is meant for your home network only.

## 7. Keep it running

The container restarts on its own after a crash, and whenever Docker Desktop
starts. To have it come back after the PC restarts:

1. Docker Desktop → **Settings** (gear icon) → **General**.
2. Turn on **Start Docker Desktop when you sign in to your computer**.
3. Click **Apply & restart**.

Docker Desktop only starts once someone signs in to Windows. If the PC must
serve photos straight after a restart with nobody signing in, set Windows to
sign in automatically, or keep using the Windows-service approach instead
of Docker.

Turn off sleep while it's serving photos: Settings → System → Power →
set "Make my device sleep" to **Never** when plugged in.

## Everyday commands

Run these in PowerShell from `C:\Git\PicBrowse`.

| Task | Command |
|---|---|
| Is it running? | `docker compose ps` |
| See the log | `docker compose logs -f` (Ctrl+C to stop watching) |
| Stop | `docker compose stop` |
| Start again | `docker compose start` |
| Restart | `docker compose restart` |
| Update after pulling new code | `git pull` then `docker compose up -d --build` |
| Remove the container (keeps thumbnails) | `docker compose down` |
| Remove the container and thumbnails | `docker compose down -v` |
| Scan the library's formats | `docker compose run --rm picbrowse node scripts/scan.js` |
| Free disk space from old images | `docker image prune` |

You can also start, stop and view logs in the Docker Desktop window under
**Containers → picbrowse**.

## Changing settings

- **Photo folder, port or "Recently added" days:** edit `.env`, then
  `docker compose up -d`.
- **Other settings** (thumbnail size, preview size): the container uses the
  defaults, because your `config.json` is deliberately not copied into the
  image.

## Differences from running with `npm start`

- **First visits are slower.** A container reading a Windows drive is slower
  than a Windows program reading it, so making thumbnails for a new folder
  takes longer. Folders already viewed are just as fast.
- **Thumbnails start again from scratch.** The container keeps its own cache
  in the `picbrowse-cache` volume and doesn't reuse the Windows one in
  `%LOCALAPPDATA%\PicBrowse\cache`, which you can delete.
- **"Recently added" may differ slightly.** Inside the container, a folder's
  creation date may not be available, so PicBrowse uses its last-modified date
  instead. A folder can then show as recent after files are added to it.

## Troubleshooting

| Problem | Fix |
|---|---|
| `docker` is not recognized | Docker Desktop isn't installed or the window needs reopening. Close and reopen PowerShell. |
| `Cannot connect to the Docker daemon` / `error during connect` | Start Docker Desktop and wait for **Engine running**. |
| `required variable PHOTOS_DIR is missing` | Create `.env` (step 4). |
| `port is already allocated` | Something else uses 5000, often the `npm start` copy. Stop it, or change `PICBROWSE_PORT` in `.env`. |
| Page loads but shows no folders | Check `PHOTOS_DIR` in `.env` uses forward slashes and the folder exists, then `docker compose up -d`. |
| `Virtualization support not detected` | Turn on virtualization in the BIOS (step 1). |
| WSL errors when Docker Desktop starts | Run `wsl --update` in an admin PowerShell and restart the PC. |
| Other devices can't connect | Check the firewall rule and that the network is Private (step 6). |
