# FM Safe Backup / Copy Plan

Audit captured on: 2026-04-16, local timezone `America/Denver`.

## Source And Destination

| Item | Path |
| --- | --- |
| Source repo path | `C:\Users\kirkb\OneDrive\Documents\Claude\Projects\Melon` |
| Proposed backup root | `C:\Users\kirkb\OneDrive\SavedBackups` |
| Proposed full repo backup destination | `C:\Users\kirkb\OneDrive\SavedBackups\Melon_full_repo_backup_2026-04-16` |
| Proposed clean working copy destination | `C:\Users\kirkb\OneDrive\SavedBackups\Melon_working_copy_backup_2026-04-16` |

## Is Copying The Whole Folder Safe?

Yes, copying the whole folder to a new destination is safe if the destination is a new backup folder and the command does not delete from the source.

Use caution with:

- `.git`: include it only when you want a restorable Git repository with branch history.
- `node_modules`: large and regenerable; safe to exclude for most backups.
- `.next`: build output/cache; regenerable and safe to exclude for most backups.
- `.vercel`: may contain local Vercel project metadata; include only if you want local deployment linkage copied.
- OneDrive placeholders/reparse points: use `robocopy /XJ` to avoid junction loops.

Do not use `robocopy /MIR` unless the destination is known to be disposable, because `/MIR` deletes destination files that are not in source.

## Option A: Full Repo Copy Including `.git`

Purpose: make a local duplicate that preserves Git history, current branch, committed history, uncommitted changes, and untracked working files.

`.git` handling: include `.git`.

Recommended command on this machine:

```powershell
$src = 'C:\Users\kirkb\OneDrive\Documents\Claude\Projects\Melon'
$dst = 'C:\Users\kirkb\OneDrive\SavedBackups\Melon_full_repo_backup_2026-04-16'
New-Item -ItemType Directory -Force -LiteralPath $dst | Out-Null
robocopy $src $dst /E /COPY:DAT /DCOPY:DAT /XJ /R:2 /W:2 /XD node_modules .next
```

Strict whole-folder copy including generated folders:

```powershell
$src = 'C:\Users\kirkb\OneDrive\Documents\Claude\Projects\Melon'
$dst = 'C:\Users\kirkb\OneDrive\SavedBackups\Melon_full_folder_backup_2026-04-16'
New-Item -ItemType Directory -Force -LiteralPath $dst | Out-Null
robocopy $src $dst /E /COPY:DAT /DCOPY:DAT /XJ /R:2 /W:2
```

Notes:

- The recommended command excludes `node_modules` and `.next` because they are large/regenerable.
- The strict command copies more, but takes longer and may copy unnecessary cache/build artifacts.
- Neither command stages, commits, pushes, or deletes source files.

## Option B: Clean Working Copy Backup Without `.git`

Purpose: make a source snapshot that is easy to inspect or zip without Git history.

`.git` handling: exclude `.git`.

Recommended command on this machine:

```powershell
$src = 'C:\Users\kirkb\OneDrive\Documents\Claude\Projects\Melon'
$dst = 'C:\Users\kirkb\OneDrive\SavedBackups\Melon_working_copy_backup_2026-04-16'
New-Item -ItemType Directory -Force -LiteralPath $dst | Out-Null
robocopy $src $dst /E /COPY:DAT /DCOPY:DAT /XJ /R:2 /W:2 /XD .git node_modules .next .vercel
```

Notes:

- This keeps current source files, docs, public assets, Supabase migration files, uncommitted tracked changes, and untracked source files.
- This does not preserve branch history or commit metadata.
- This is usually the safest backup to hand off or inspect outside Git.

## Safest Next Step

Run Option A first to preserve the exact repository state including `.git`, then run Option B if a clean source-only copy is also desired.

Because the working tree is dirty and GitHub sync is not complete, the safest first backup is:

```powershell
$src = 'C:\Users\kirkb\OneDrive\Documents\Claude\Projects\Melon'
$dst = 'C:\Users\kirkb\OneDrive\SavedBackups\Melon_full_repo_backup_2026-04-16'
New-Item -ItemType Directory -Force -LiteralPath $dst | Out-Null
robocopy $src $dst /E /COPY:DAT /DCOPY:DAT /XJ /R:2 /W:2 /XD node_modules .next
```

