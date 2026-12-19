// The "What's new" log. Newest first. Add an entry with every update.
// for: 'all' | 'engineer' | 'client' — who sees the item.
export const CHANGELOG = [
  { id: 'portal-refs', date: '2026-12-19', title: 'Smarter Portal sends', items: [
    { for: 'engineer', text: 'When a client sends a song plus its reference, demo or rough (like “Talkin’” + “Reference MP3”), it’s one song now, not two: the project is named after the song, the reference files go in a Reference folder inside the song’s Dropbox folder, and a reference they upload as audio becomes the song’s demo.' },
  ] },
  { id: 'team-approvals', date: '2026-12-18', title: 'Everyone on the team approves', items: [
    { for: 'client', text: 'If an artist has a team, each person approves for themselves, and you can see who has (like “2 of 3 approved”). The mix is final once everyone has. Approved by accident? Tap Take back my approval.' },
    { for: 'engineer', text: 'You can see who on the team has approved each mix, and remove anyone’s approval with ×. Your own Approve still marks it final right away.' },
  ] },
  { id: 'autoplay-asleep', date: '2026-12-18', title: 'Keeps playing with your phone asleep', items: [
    { for: 'all', text: 'The next song now lines up and starts from the music’s own clock, so a project keeps playing song to song with the screen off.' },
  ] },
  { id: 'autoplay-fix', date: '2026-12-18', title: 'Autoplay carries on through a project', items: [
    { for: 'all', text: 'Playing a project now always moves on to the next song. Songs with nothing to play yet (no mix, or just files from the Portal) are skipped instead of stopping playback.' },
  ] },
  { id: 'remind-now', date: '2026-12-18', title: 'Remind a client now', items: [
    { for: 'engineer', text: 'Send the “waiting on your notes” email yourself: + › Remind client for every song waiting in the project, or ⋯ › Send a reminder on one song.' },
    { for: 'all', text: 'The back arrow on a song’s view now always returns to the project, even when you opened it from a link or notification.' },
  ] },
  { id: 'phone-playback', date: '2026-12-18', title: 'Smoother listening on phones, sharper waveforms', items: [
    { for: 'all', text: 'On phones, only the song you hear streams now (no silent second version in the background), and the next song only loads once the current one is fully in, so playback doesn’t skip.' },
    { for: 'all', text: 'Waveforms show more detail on phones and keep the shape of quiet parts. Songs that showed a flat line now draw their real waveform.' },
    { for: 'all', text: 'The bottom tabs and player stay pinned to the bottom on iPhone after typing.' },
  ] },
  { id: 'waiting-reminders', date: '2026-12-18', title: 'Reminders when a mix is waiting', items: [
    { for: 'client', text: 'If a new mix has been waiting on your notes or approval for 3 days, we’ll send a friendly reminder (then every 3 days, a few times at most). Turn it off under Reminders in your notification settings.' },
    { for: 'engineer', text: 'Clients get an automatic “waiting on your notes” email 3 days after a mix goes out, then every 3 days while they haven’t left notes or approved it (up to 4 times per mix). A new mix restarts the clock. Nothing goes out for mixes older than 30 days, playlists, or private versions.' },
  ] },
  { id: 'playlists', date: '2026-12-16', title: 'Playlists', items: [
    { for: 'engineer', text: 'Turn any project into a playlist from + › Playlist. It’s just for you (clients and artists don’t see it), and it drops the mix stuff: no review status, Demo tags, due dates, approvals, updates or texts. It stays out of your Home counts and the Calendar.' },
  ] },
  { id: 'phone-layers', date: '2026-12-16', title: 'Cleaner layers on phones', items: [
    { for: 'all', text: 'When a menu, share panel or sheet opens on your phone, the mini player and tabs slide out of the way and come back when it closes, so nothing overlaps.' },
  ] },
  { id: 'private-versions', date: '2026-12-15', title: 'Listen first: new versions start private', items: [
    { for: 'engineer', text: 'A version you upload now starts private: only you can play it. Tap Make live (on the song row or the version) and clients can listen, and the “ready to listen” update and text go out then. You can also make any version private again from its ⋯ menu.' },
  ] },
  { id: 'mp3', date: '2026-12-14', title: 'MP3s of approved mixes', items: [
    { for: 'all', text: 'Once a WAV mix is approved, you can also download it as a 256 kbps MP3 at the same sample rate (MP3 tops out at 48 kHz, so 88.2/96 kHz come down to 44.1/48).' },
    { for: 'engineer', text: 'The finals email has WAV and MP3 buttons for each song. Download MP3 is also in each version’s ⋯ menu.' },
  ] },
  { id: 'xfer-preview', date: '2026-12-14', title: 'Send links get their own preview', items: [
    { for: 'engineer', text: 'A Send files link now previews with your photo, the title, and how many files and how big — not the Portal card. The download page shows just your name and photo, with the title bigger.' },
  ] },
  { id: 'upload-bar', date: '2026-12-14', title: 'A better upload bar', items: [
    { for: 'engineer', text: 'Send files shows a big live percentage, a glowing bar, speed, time left and which file is going up.' },
  ] },
  { id: 'send-tidy', date: '2026-12-14', title: 'Sending, tidied up', items: [
    { for: 'engineer', text: 'Send files is just files, who to, and Send. Title, message and expiry sit under More options. The title fills in from the file or folder name.' },
    { for: 'engineer', text: 'After you get a link, the form greys out as a record of what’s in it. Press New send to start another.' },
    { for: 'all', text: 'Download all saves as CTRL-ROOM_<title>.zip. An expired link says so and offers a Contact button to ask for the files again.' },
  ] },
  { id: 'sent-box', date: '2026-12-14', title: 'Sent files: a box, your face, and expiry notices', items: [
    { for: 'engineer', text: 'Portal now has a Sent tab: every send with who it went to, size, downloaded or not, and when it expires. Copy the link again or end it early.' },
    { for: 'engineer', text: 'Links default to 2 weeks. You get a heads-up the day before one runs out unopened, and a notice once it has expired.' },
    { for: 'all', text: 'The download page shows who sent the files with their photo, and says clearly when the files have expired.' },
  ] },
  { id: 'send-expiry', date: '2026-12-14', title: 'Pick when a send expires', items: [
    { for: 'engineer', text: 'When you send files to anyone, choose how long the link lasts: 1 day, 3 days, 1 week, 2 weeks, 30 days or 90 days. The email and the download page show it.' },
  ] },
  { id: 'send-anyone', date: '2026-12-14', title: 'Send files to anyone (your own WeTransfer)', items: [
    { for: 'engineer', text: 'Portal › Send files › “Anyone · link”: drop files or a whole folder, add emails if you want, and get a link to copy. It lasts 30 days, shows a live progress bar with speed and time left, and you’re told the first time it’s downloaded. The other side gets a clean page with Download all (one zip) or each file.' },
  ] },
  { id: 'drop-artist', date: '2026-12-11', title: 'Artist name on drop links', items: [
    { for: 'all', text: 'Project drop links now say who it’s for: “for SUPERMAN by SWAIZY”.' },
  ] },
  { id: 'drop-anim', date: '2026-12-11', title: 'Drop links come alive', items: [
    { for: 'all', text: 'Project drop links animate in, the arrow floats while waiting, the box leans in when you drag files over, files slide into the list, the progress bar shimmers and the check pops when it’s sent.' },
  ] },
  { id: 'archived-note', date: '2026-12-11', title: 'Archived projects say so', items: [
    { for: 'all', text: 'An archived project (and its share links) now says it’s in the archives and to ask your engineer to grab it from there.' },
  ] },
  { id: 'link-intro', date: '2026-12-11', title: 'A first-open moment on share links', items: [
    { for: 'all', text: 'When someone opens a share link, the cover blooms in, the title rises and the waveform draws across. It plays once per open, not again while they’re listening.' },
  ] },
  { id: 'note-lines', date: '2026-12-11', title: 'Note lines on the waveform', items: [
    { for: 'all', text: 'Each timed note draws a thin line straight through the waveform down to its number, like SoundCloud, so you can see exactly where it lands.' },
  ] },
  { id: 'recent-first', date: '2026-12-11', title: 'Recent projects first', items: [
    { for: 'all', text: 'Projects you’ve worked on most recently sit at the top of the sidebar and Home.' },
  ] },
  { id: 'share-simple', date: '2026-12-11', title: 'Simpler sharing', items: [
    { for: 'all', text: 'Share is now one big Copy link button (plus Share… on phones). Comments, versions, approve, downloads and reset live under “Link settings”.' },
  ] },
  { id: 'more-covers', date: '2026-12-11', title: 'More generated cover looks', items: [
    { for: 'all', text: 'Generated covers keep the same soft, grainy vibe in six looks: glow blobs, aurora bands, a horizon with a sun, a colour mesh, a light pastel wash and a diagonal split, with more colour schemes. Link previews match.' },
  ] },
  { id: 'bell-simple', date: '2026-12-11', title: 'Simpler notifications', items: [
    { for: 'all', text: 'Notifications are one short line each, and repeats fold together (“Kristian left 5 notes on Superman”, “Kristian played Superman 3×”).' },
    { for: 'all', text: 'Tap the spinning cover in the mini player to play or pause.' },
    { for: 'all', text: 'Dragging through a song is smooth now, and pages scroll smoother while music plays.' },
    { for: 'all', text: 'No more vinyl record: covers are clean squares on projects, songs and the full player.' },
  ] },
  { id: 'no-stutter', date: '2026-12-10', title: 'Smoother playback', items: [
    { for: 'all', text: 'Fixed stutter when a song starts: the song you hear now gets the whole connection until it has a good cushion buffered, then the version you’d compare against loads quietly behind it.' },
  ] },
  { id: 'gapless-2', date: '2026-12-10', title: 'Back-to-back with no gap, and quicker to start', items: [
    { for: 'all', text: 'Songs now flow straight into the next one: the next song is buffered ahead and starts right as the last one ends.' },
    { for: 'all', text: 'Playback starts faster. Only the song you’re playing (and the version you’re most likely to compare) downloads, instead of every version at once.' },
  ] },
  { id: 'drop-first-project', date: '2026-12-08', title: 'Start a project by dropping files', items: [
    { for: 'engineer', text: 'The + next to Projects opens a New project window. Drop mixes, a demo MP3, a folder of stems or a zip (or drop them right on the +), and it sorts them into songs and fills in the project name and artist from the file names. Check what each file is (Demo, Mix or File), fix any names, and hit Create. Mixes go in as v1, v2…, the demo goes under them, and stems and zips land in Dropbox like a Portal send. No files yet? “Just name it” still works.' },
    { for: 'engineer', text: 'New folder is now the small folder button next to the +.' },
  ] },
  { id: 'reupload', date: '2026-12-06', title: 'Re-uploads just go in', items: [
    { for: 'engineer', text: 'Re-uploading a file you deleted goes straight in, with no warnings. If a file matches one that’s still on the song (same name or size), you’re asked: new version, its own song, or skip.' },
  ] },
  { id: 'slick-pass', date: '2026-12-06', title: 'Comms, a cleaner tracklist and a touch of glass', items: [
    { for: 'all', text: 'New Comms dropdown under Nerd stuff: one timeline of everything on the project: notes and replies per version (“Kristian left 5 notes on v2”), updates, texts, file sends, downloads and invoices. Click a line to open that song.' },
    { for: 'all', text: 'The tracklist starts simpler (title, version, time); add BPM, LUFS and more from Columns. Total time, Columns and Select now sit on one line.' },
    { for: 'all', text: 'A light glass finish on the player and buttons, and presses that spring back.' },
    { for: 'client', text: 'Listening from a link without an account? A small card explains why signing up is better and how to add CTRL ROOM to your phone’s home screen.' },
  ] },
  { id: 'loader-moves', date: '2026-12-06', title: 'The loading logo moves', items: [
    { for: 'all', text: 'When CTRL ROOM opens, light sweeps across the logo with a small bar underneath, so it never looks stuck while things load.' },
  ] },
  { id: 'portal-autoproject', date: '2026-12-06', title: 'Portal sends make their own project', items: [
    { for: 'engineer', text: 'When someone sends files or a demo through the Portal for something new, its project and songs are made right away, so notes and the demo have a home.' },
  ] },
  { id: 'done-readable', date: '2026-11-30', title: 'Done notes are readable', items: [
    { for: 'engineer', text: 'Notes you’ve ticked done still sit under “Completed”, but now show their full text instead of one cut-off line. Click the check to reopen one.' },
  ] },
  { id: 'open-per-version', date: '2026-11-30', title: 'Note counts show what’s still open, per version', items: [
    { for: 'engineer', text: 'Note numbers now count only the client’s notes you haven’t ticked done. On a song it’s the current version’s open notes, and each version in the list shows its own. Click the number to open that version’s notes.' },
    { for: 'all', text: 'If the version you’re on has no notes but others do, the Notes tab shows every version’s notes (each marked with its version). “N open notes” at the top does the same.' },
  ] },
  { id: 'preview-art', date: '2026-11-30', title: 'Link previews use your real cover art', items: [
    { for: 'all', text: 'Songs without an uploaded cover now show the same generated artwork in text and DM previews as in the app, with the name in CTRL ROOM’s font.' },
  ] },
  { id: 'rename-fix', date: '2026-11-13', title: 'Renaming songs works again', items: [
    { for: 'engineer', text: 'Right-click a song (or use its ⋯ menu) and pick Rename. You can also double-click its name, or use the pencil when its comments are open.' },
  ] },
  { id: 'phone-track', date: '2026-11-12', title: 'Comments fit better on phones', items: [
    { for: 'all', text: 'On phones, tap a comment to show reply, react and delete. The version list stays on screen, and note markers that are close together drop to a second row instead of overlapping.' },
  ] },
  { id: 'notes-bar', date: '2026-11-12', title: 'Note counts on projects', items: [
    { for: 'engineer', text: 'The open notes list is gone from project pages. Each project in the sidebar now shows a number for its open client notes instead.' },
    { for: 'engineer', text: 'Sending a new version clears that song’s note number, even if you didn’t tick the notes off. Only notes left after the newest mix count. The notes themselves stay.' },
  ] },
  { id: 'inline-comments', date: '2026-11-12', title: 'Comments right on the project', items: [
    { for: 'all', text: 'Click a version (or Comment on a song) and its waveform and comments open right on the project page, no extra page to load. Switch versions from the pill at the top; Back takes you to the list where you were.' },
  ] },
  { id: 'quiet-comments', date: '2026-11-12', title: 'Cleaner comments, click to play versions', items: [
    { for: 'all', text: 'Comments are cleaner: name, time and the note. Reply, react and delete show when you hover a comment.' },
    { for: 'engineer', text: 'Notes you mark done fold into one-line rows under “Completed”. Click one to open it, or the check to reopen it.' },
    { for: 'all', text: 'Click a version’s name to play it.' },
    { for: 'engineer', text: 'Rename a version or change its number from its ⋯ menu.' },
    { for: 'all', text: 'Song rows are cleaner: a Comment button shows when you hover, and the versions badge opens the full list. Download any version from its ⋯ menu.' },
  ] },
  { id: 'portal-hold', date: '2026-11-12', title: 'Portal sends wait for you', items: [
    { for: 'engineer', text: 'Files a client sends through the Portal stay in the Portal inbox. No project, song or “files received” shows up until you click + Add to projects on that send.' },
    { for: 'client', text: 'Files you send go to your engineer first. They show up in CTRL ROOM once your engineer adds them.' },
  ] },
  { id: 'previews-stay-current', date: '2026-11-10', title: 'Link previews stay up to date', items: [
    { for: 'all', text: 'Change a cover or rename a song or project, and every link to it shows the new cover and name the next time it’s pasted, including links you already sent. File-request links update the same way.' },
  ] },
  { id: 'previews-everywhere', date: '2026-11-10', title: 'Every link has a preview', items: [
    { for: 'all', text: 'Any CTRL ROOM link shows a preview card when you paste it in a text or DM. Songs and projects show their cover; file-request links show “Send files for <project>”; sendfileshere.com has its own card.' },
  ] },
  { id: 'new-logo', date: '2026-11-10', title: 'A new logo', items: [
    { for: 'all', text: 'CTRL ROOM has a new logo: a room drawn in clean lines, white in the app, and black on white for the app icon and browser tab.' },
  ] },
  { id: 'portal-count', date: '2026-11-10', title: 'Portal count and one-click downloads', items: [
    { for: 'engineer', text: 'Portal shows a little number when sends are waiting for you.' },
    { for: 'engineer', text: 'Download in the Portal inbox just downloads: in an older Mac app the zip is made in your regular browser, no update needed.' },
  ] },
  { id: 'project-notes', date: '2026-11-10', title: 'All open notes on the project page', items: [
    { for: 'engineer', text: 'Open a project and every open client note is at the top, grouped by song with its time. Tick them off right there, or click one to open the song’s notes.' },
    { for: 'engineer', text: 'On desktop the breadcrumb trail is gone; a Back link sits top left instead.' },
  ] },
  { id: 'anywhere-deliver', date: '2026-11-10', title: 'Deliver from anywhere, request files from any project', items: [
    { for: 'engineer', text: 'Drag mixes onto the window from any page. They go to the song with the same name as a new version; new names become new songs.' },
    { for: 'engineer', text: 'Project + › Request files: the project’s drop link, ready to copy or email to the artist’s team with a note.' },
    { for: 'engineer', text: 'A calmer sidebar: Artists and People share one spot (switch at the top of the page), Portal sits with the main pages, and What’s new, About and the Mac app moved down by Settings. The project + menu is one short line per item.' },
  ] },
  { id: 'upload-progress', date: '2026-11-09', title: 'Upload progress', items: [
    { for: 'engineer', text: 'Uploading mixes and demos shows a live progress bar with the percent, speed and time left.' },
    { for: 'engineer', text: 'Up to 4 songs upload at the same time (was 3).' },
  ] },
  { id: 'merge-twins', date: '2026-11-09', title: 'No more twin songs', items: [
    { for: 'engineer', text: 'If Portal files made their own song next to the real one with the same name, they’re folded into the real song (updates and notes move over), so Home and the song page say the same thing.' },
    { for: 'engineer', text: 'A song stops counting as due or overdue once a mix is delivered on or after its due date.' },
    { for: 'engineer', text: 'Home shows “3 open notes ›” on due songs, and a song page has an “open notes ↓” button that jumps straight to them.' },
  ] },
  { id: 'live-sync', date: '2026-11-09', title: 'Everything stays in sync', items: [
    { for: 'all', text: 'Home, projects, songs, the calendar, the Portal inbox and the sidebar now refresh on their own: when you come back to the window, every 20 seconds while open, and right away after any change, so a status reads the same everywhere.' },
    { for: 'engineer', text: 'Each note has a check circle. Tap it once the note is handled in the mix; tap again to reopen. Only you see it.' },
  ] },
  { id: 'post-update', date: '2026-11-04', title: 'Post an update in one tap', items: [
    { for: 'engineer', text: 'Project + › Post an update: write it once (or tap a quick one like “Started mixing”), pick all songs or a few, and the artist’s team gets one email.' },
    { for: 'engineer', text: 'Each song’s ⋯ menu has Post an update too.' },
  ] },
  { id: 'demos-clear', date: '2026-11-03', title: 'Demos are clearly demos', items: [
    { for: 'all', text: 'Songs that only have a demo show a small DEMO tag (project list, player, share links), and there’s no Approve button on a demo, only on mixes.' },
    { for: 'all', text: 'Share links: the mini player slides up once you scroll down a little and goes away near the top.' },
    { for: 'all', text: 'Waveforms are now drawn from loudness, not single peaks, so loud masters show their real shape. Older songs get redrawn the next time the engineer opens the project.' },
  ] },
  { id: 'wave-detail', date: '2026-11-03', title: 'More detailed waveforms', items: [
    { for: 'all', text: 'Waveforms show more shape: finer bars, and quiet and loud parts look different instead of one solid block.' },
  ] },
  { id: 'speed-pass', date: '2026-11-03', title: 'Faster and lighter', items: [
    { for: 'all', text: 'Share links open faster: all songs are prepared at once, the version you hear loads first, and the logo never waits more than 1.5 seconds.' },
    { for: 'all', text: 'The player stops its animation loop while paused, so the app uses less battery on phones and laptops.' },
  ] },
  { id: 'cover-tint', date: '2026-11-03', title: 'A hint of the cover’s colour', items: [
    { for: 'all', text: 'Share links and the player pick up a faint, light wash of the cover’s colour behind the page, without hiding anything.' },
  ] },
  { id: 'plain-bg', date: '2026-11-03', title: 'Cleaner backgrounds, covers fixed in Safari', items: [
    { for: 'all', text: 'Share links and the player no longer paint the cover art across the background. Just the cover on a plain page.' },
    { for: 'all', text: 'Fixed uploaded covers showing giant in Safari on share links.' },
  ] },
  { id: 'link-safari', date: '2026-11-03', title: 'Share links look right in Safari', items: [
    { for: 'all', text: 'Fixed share links in Safari where the cover glow showed as a giant hard shape and covered the song names.' },
  ] },
  { id: 'signin-codes', date: '2026-11-03', title: 'Sign-in codes always go out', items: [
    { for: 'all', text: 'Email sign-in codes now come from CTRL ROOM’s own email, so they no longer stop after a few an hour.' },
  ] },
  { id: 'people-remove', date: '2026-11-03', title: 'Remove people from teams', items: [
    { for: 'engineer', text: 'People: hover an artist tag and click × to take that person off the team. The trash button deletes their account (projects and files stay).' },
  ] },
  { id: 'inbox-zip', date: '2026-11-03', title: 'Sends download as one zip', items: [
    { for: 'engineer', text: 'Portal inbox Download now gives you a single .zip (folders kept) instead of every file separately. The Mac app saves it to Downloads and shows it in Finder.' },
  ] },
  { id: 'newfiles-clear', date: '2026-11-03', title: 'New-files alerts clear themselves', items: [
    { for: 'engineer', text: 'Opening the Portal inbox or downloading a send clears its “New files received” note on the project and its bell alert.' },
  ] },
  { id: 'newfiles-note', date: '2026-11-03', title: 'Cleaner project page for Portal files', items: [
    { for: 'engineer', text: 'Files sent through the Portal with no mix or demo no longer show up as a grey song row. The project shows a small “New files received” note that opens the Portal inbox.' },
    { for: 'engineer', text: 'Portal inbox Download: retries with a fresh sign-in, and if it still can’t get the files it opens the folder on dropbox.com.' },
  ] },
  { id: 'inbox-download', date: '2026-11-03', title: 'Download a send to your computer', items: [
    { for: 'engineer', text: 'Portal inbox: Download grabs everything in a send from Dropbox. In the Mac app it lands in one folder in Downloads (sub-folders kept) and opens in Finder. Then it’s marked downloaded and archived.' },
  ] },
  { id: 'inbox-autoarchive', date: '2026-11-03', title: 'Downloaded sends archive themselves', items: [
    { for: 'engineer', text: 'Portal inbox: Mark downloaded now moves the send to Archived, so your inbox only shows what still needs grabbing. Move to inbox brings one back.' },
  ] },
  { id: 'rightclick', date: '2026-11-03', title: 'Right-click and keyboard shortcuts', items: [
    { for: 'all', text: 'Right-click a song in a project to open its menu right there: share, download, rename, versions and more.' },
    { for: 'engineer', text: 'In a project: ⌘A selects every song, Delete removes the selected ones (after a confirm), Esc cancels.' },
  ] },
  { id: 'bigdrop', date: '2026-11-03', title: 'Send links are one big drop box', items: [
    { for: 'engineer', text: 'A project’s send link now opens a single big “Drop files” box. No form, no project details. Folders and files named after a song go into that song.' },
    { for: 'all', text: 'Sending files on the Portal now links to the ARTHOUSE Terms of Service.' },
    { for: 'all', text: 'Each Portal send can now be up to 5 GB (was 2 GB).' },
  ] },
  { id: 'gapless', date: '2026-11-03', title: 'No gaps between songs', items: [
    { for: 'all', text: 'Near the end of a song, the next one in the project loads in the background, so it starts right away with no gap (in the app and on share links).' },
  ] },
  { id: 'portal-links', date: '2026-11-03', title: 'Send-files links and sending to artists', items: [
    { for: 'engineer', text: 'Portal › Link for one project: a sendfileshere link that drops files straight into that project. No account or project-picking for the sender.' },
    { for: 'engineer', text: 'Portal › Send files to an artist: stems, instrumentals, anything. They get a download button for each, and you get a confirmation.' },
  ] },
  { id: 'menu-trim', date: '2026-11-03', title: 'A shorter ⋯ menu', items: [
    { for: 'all', text: 'The ⋯ on each song is smaller and shorter: Share, Download and the main actions up top; versions, rename, reorder and details under More….' },
    { for: 'engineer', text: 'Delete a song’s demo from its ⋯ menu (or the versions list). Deletes now confirm they actually happened.' },
  ] },
  { id: 'drop-cover', date: '2026-11-03', title: 'Drag in cover art', items: [
    { for: 'all', text: 'Drag an image onto a project or song cover to make it the new cover art (if you can edit it).' },
  ] },
  { id: 'team-admins', date: '2026-11-03', title: 'Artists run their own team', items: [
    { for: 'client', text: 'If you’re the Artist or an Admin on a team, you can add and remove people and set their roles from the artist page.' },
    { for: 'all', text: 'A team can have more than one Artist (great for duos and features), and anyone added to a team gets an email (or an invite to join).' },
  ] },
  { id: 'instant-ab', date: '2026-11-03', title: 'Instant play and version switching', items: [
    { for: 'all', text: 'Every version of a song now loads together and plays in sync (you only hear one), so flipping between versions is instant, with no gap.' },
    { for: 'all', text: 'Share links show the logo for a moment while the song loads, then play the moment you tap.' },
  ] },
  { id: 'one-at-a-time', date: '2026-11-03', title: 'One song at a time', items: [
    { for: 'all', text: 'Only one thing plays at once: starting a song pauses any other player, including share links and CTRL ROOM open in another tab or window.' },
  ] },
  { id: 'no-stale', date: '2026-11-03', title: 'Links always show the latest', items: [
    { for: 'all', text: 'Fixed share links showing an old list of versions and play links that had expired (so the play button wouldn’t start). Everything is fetched fresh now.' },
  ] },
  { id: 'link-autoupdate', date: '2026-11-03', title: 'Share links stay up to date', items: [
    { for: 'all', text: 'Share links refresh themselves when CTRL ROOM updates (never in the middle of a song), so everyone on a link gets the newest version.' },
    { for: 'engineer', text: 'Uploads up to 2 GB per file.' },
  ] },
  { id: 'link-versions', date: '2026-11-03', title: 'Versions on share links', items: [
    { for: 'all', text: 'Share links have a version button: flip between every version (and the demo) and keep your spot in the song.' },
    { for: 'engineer', text: 'Share › “All versions on the link” turns it off for a project if you only want the current mix heard.' },
  ] },
  { id: 'send-finals', date: '2026-11-02', title: 'Send to artist', items: [
    { for: 'engineer', text: 'Approved projects get a yellow “Send to artist” button: it emails the artist’s team the approved files with a download button for each, and you get a confirmation email and phone notification. Also in a song’s ⋯ menu as “Send file to artist”.' },
  ] },
  { id: 'approved-downloads', date: '2026-11-02', title: 'Approved? Make it downloadable', items: [
    { for: 'engineer', text: 'When songs in a project get approved and downloads are off, the project shows “Make it downloadable?”. One tap turns downloads on and emails the client that their mixes are ready.' },
  ] },
  { id: 'download-alerts', date: '2026-11-02', title: 'Know when clients download', items: [
    { for: 'engineer', text: 'When a client downloads a mix (from the app or a share link) you get it in your bell, by email and on your phone, and it’s noted on the song’s timeline. Turn it off in Settings › Notifications › Downloads.' },
  ] },
  { id: 'logic-notes', date: '2026-11-02', title: 'Notes for Logic', items: [
    { for: 'engineer', text: 'Logic markers: one tap saves a song’s open notes as a .mid file. Drag it into your Logic session and each note becomes a marker at its exact second.' },
  ] },
  { id: 'faster-uploads', date: '2026-11-02', title: 'Faster uploads', items: [
    { for: 'engineer', text: 'Mixes upload while CTRL ROOM reads the waveform and loudness, instead of one after the other, and several songs go up at once.' },
    { for: 'all', text: 'The Portal sends up to 3 files at the same time, so a folder of stems finishes much sooner.' },
  ] },
  { id: 'version-picker', date: '2026-11-02', title: 'One version button', items: [
    { for: 'all', text: 'The players show one small button with the version you’re on. Tap it for the list (active on top) and pick another; you keep your spot.' },
  ] },
  { id: 'version-order', date: '2026-11-02', title: 'Newest is active, and you choose the order', items: [
    { for: 'engineer', text: 'Every new upload becomes the active version: it’s on top and plays first. Drag versions to reorder them (or use ⋯ › Move up / Move down); whatever’s on top is active.' },
    { for: 'all', text: 'The mini player and every player pick up a new version right away.' },
  ] },
  { id: 'reply-email', date: '2026-11-02', title: 'Replies reach the artist', items: [
    { for: 'engineer', text: 'When you reply to an artist’s note, they get an email (and a phone notification) with their note and your reply. New notes have an “Email the artist” box, on by default.' },
  ] },
  { id: 'approve-clear', date: '2026-11-02', title: 'A clear Approve button', items: [
    { for: 'client', text: 'A yellow Approve button sits right in the player and on share links, with a quick tip the first time. Tap it, confirm, and your engineer gets told it’s final.' },
    { for: 'engineer', text: 'Share › “Approve button on the link” turns it on or off for that project’s links (on by default).' },
  ] },
  { id: 'seamless-versions', date: '2026-11-02', title: 'Instant version switching', items: [
    { for: 'all', text: 'Switching between the demo and versions is seamless: the music keeps going until the next version is ready at the same spot, and the others stay warmed up while you listen.' },
  ] },
  { id: 'qtag', date: '2026-11-02', title: 'Tap Lossless', items: [
    { for: 'all', text: 'The player shows a quiet Lossless tag under the waveform, like Apple Music. Tap it to see the format and resolution of what you’re hearing.' },
  ] },
  { id: 'np-clean', date: '2026-11-02', title: 'A cleaner player', items: [
    { for: 'all', text: 'The pop-out player is simpler: the song and artist, one row with versions plus comment and download icons, the waveform with a small Lossless tag, and the controls.' },
  ] },
  { id: 'demos-easy', date: '2026-11-02', title: 'Demos from the + menu', items: [
    { for: 'engineer', text: 'Project + › Add demos: add a demo to any song, or drop demo files to make new songs from their names.' },
    { for: 'engineer', text: 'Fixed “Add files / mixes” not opening your files in the Mac app.' },
    { for: 'all', text: 'The Lossless badge now only shows in the full player, not the mini one.' },
  ] },
  { id: 'yellow-wave', date: '2026-11-02', title: 'New waveform look', items: [
    { for: 'all', text: 'Every player now has the About-page waveform: chunky yellow bars for what you’ve heard, a glowing white playhead, yellow note dots and white note bubbles.' },
  ] },
  { id: 'two-doors', date: '2026-11-02', title: 'A calmer sign-in page', items: [
    { for: 'all', text: 'Sign in or “I’m new”: one switch, and the card turns over to show how to make an account or take the tour. “Private by design” in the corner explains how your music is protected.' },
  ] },
  { id: 'about-page', date: '2026-11-02', title: 'About CTRL ROOM', items: [
    { for: 'all', text: 'A new About page (ctrl-room.app/about) that plays through how CTRL ROOM works as you scroll. Find it in the sidebar (or the You tab on phones) under About CTRL ROOM.' },
  ] },
  { id: 'artist-pill', date: '2026-11-02', title: 'Quieter artist list', items: [
    { for: 'all', text: 'Artists with nothing in progress no longer say “All approved”. The spot just stays empty.' },
  ] },
  { id: 'auto-artist', date: '2026-11-02', title: 'Artists join themselves', items: [
    { for: 'engineer', text: 'The Portal asks “I’m the…” (Artist, Manager…). Once that person makes an account and confirms their email, they’re put on that artist automatically, as the verified artist if they said Artist, instead of showing up as a contact.' },
  ] },
  { id: 'stay-signed-in', date: '2026-11-02', title: 'Stay signed in + Mac notifications', items: [
    { for: 'all', text: 'You stay signed in on your phone, even when Safari clears website data after a week away. Signing out still signs you out.' },
    { for: 'all', text: 'A remembered device (two-step) stays remembered as long as you keep using it.' },
    { for: 'all', text: 'Mac app: notifications in the corner of your screen and an unread count on the Dock icon. Turn on in Settings › Notifications.' },
  ] },
  { id: 'push-confirm', date: '2026-11-02', title: 'Phone notifications + email confirmation', items: [
    { for: 'all', text: 'Get CTRL ROOM notifications on your phone: Settings › Notifications › Phone notifications. On iPhone, add CTRL ROOM to your Home Screen first.' },
    { for: 'engineer', text: 'Pings for new files, notes, approvals and sign-ups. Artists get one when a new mix is ready or you leave a note.' },
    { for: 'all', text: 'New accounts get a “Confirm your email” link right away; one tap and their projects unlock.' },
  ] },
  { id: 'signup-nudges', date: '2026-11-02', title: 'Easier sign-ups', items: [
    { for: 'all', text: 'Signing up asks what you do (Artist, Manager, Producer…). Every new account sets a password, including ones that start from an email code.' },
    { for: 'engineer', text: 'People shows each person’s title, with a one-tap “Add to <artist>” that picks the matching role.' },
    { for: 'engineer', text: 'People › “Invite them all”: everyone with an email in CTRL ROOM but no account gets an invite (team members land right in their projects).' },
    { for: 'engineer', text: 'Portal senders without an account get a “Make your account” button in their receipt, and one reminder a day later. Invites nobody opened get one reminder too.' },
  ] },
  { id: 'preview-fix', date: '2026-10-29', title: 'Link previews, take two', items: [
    { for: 'all', text: 'Preview pictures load much faster (and get cached), so iMessage shows the big cover instead of a small icon.' },
    { for: 'client', text: 'Share links: one Download all button, plus a download icon on each song.' },
  ] },
  { id: 'copy-feedback', date: '2026-10-29', title: 'Copy link confirms', items: [
    { for: 'all', text: 'Copy link turns green and says “✓ Copied” so you know it worked.' },
    { for: 'engineer', text: 'New Mac app icon: solid black with a plain white logo.' },
  ] },
  { id: 'big-previews', date: '2026-10-29', title: 'Bigger link previews', items: [
    { for: 'all', text: 'Links show up like a music card in iMessage and other apps: big cover art and the song or project name. Works for share links and for project and song links from the app.' },
    { for: 'engineer', text: 'Cleaner Downloads switch in Share (Off / Team / Anyone).' },
  ] },
  { id: 'link-downloads', date: '2026-10-29', title: 'Downloads on share links', items: [
    { for: 'engineer', text: 'In Share, pick who can download from the link: Off, Artist team (signed in) or Anyone with the link.' },
    { for: 'all', text: 'Tap a comment icon again to close the comment box, in the app and on share links.' },
  ] },
  { id: 'download-all', date: '2026-10-29', title: 'Download the whole project', items: [
    { for: 'all', text: 'A Download button next to Share on every project: grab one song or all of them as a zip. Files are named exactly like the tracklist.' },
    { for: 'client', text: 'It’s grayed out with a lock until your engineer turns downloads on.' },
  ] },
  { id: 'plus-downloads', date: '2026-10-29', title: 'Downloads from the + menu', items: [
    { for: 'engineer', text: 'Turn downloads on or off for a project right from its + menu (Allow downloads).' },
  ] },
  { id: 'player-download', date: '2026-10-29', title: 'Download button', items: [
    { for: 'all', text: 'A Download button sits next to Comment in the player and saves the version you’re hearing. Artists see it once downloads are switched on for the project.' },
  ] },
  { id: 'email-log', date: '2026-10-29', title: 'Portal emails + tidy Dropbox folders', items: [
    { for: 'engineer', text: 'Portal sends always email you and the sender now, even if a Dropbox step hiccups. If the Portal’s own sender isn’t verified yet, it sends from your main address instead.' },
    { for: 'engineer', text: 'Settings › Studio › Email invites has “Send test email” and a Recent emails list showing what went out, or exactly why it didn’t.' },
    { for: 'engineer', text: 'Files from the Portal land in Dropbox as Artist › Song (date) › files, one folder per artist and a folder for each send.' },
  ] },
  { id: 'old-tab-fix', date: '2026-10-29', title: 'Nothing gets “undone”', items: [
    { for: 'all', text: 'Fixed settings looking blank (profile, email invites) in a tab still open on the old address. If something can’t be checked, CTRL ROOM now says so instead of showing it empty.' },
  ] },
  { id: 'names-in-plays', date: '2026-10-29', title: 'Names on listens', items: [
    { for: 'engineer', text: 'Notifications and Activity show who listened by their display name (or “Someone on a share link”).' },
  ] },
  { id: 'player-tap-fix', date: '2026-10-29', title: 'Player buttons work again', items: [
    { for: 'all', text: 'Fixed the player’s Comment button (and other buttons) not responding: a see-through layer was sitting on top of the player.' },
  ] },
  { id: 'seal-kinds', date: '2026-10-29', title: 'Three kinds of verified', items: [
    { for: 'all', text: 'Yellow seal: verified artist. White seal: verified engineer. Gray seal: verified user. Hover a seal to see what it means.' },
  ] },
  { id: 'artist-verified', date: '2026-10-29', title: 'Verified artists', items: [
    { for: 'engineer', text: 'An artist is only Verified once the artist’s own email is verified: mark it as “Artist” on their Team list (or tick “The first email is the artist’s own” when adding them). Team members don’t count.' },
    { for: 'all', text: 'Verified artists and engineers get the yellow seal. Everyone else who’s verified gets a gray one.' },
  ] },
  { id: 'people-and-domain', date: '2026-10-29', title: 'People, your photo, and one address', items: [
    { for: 'all', text: 'CTRL ROOM always opens on ctrl-room.app now. The old Vercel address sends you there automatically.' },
    { for: 'all', text: 'Everyone can set a full name, display name and photo in Settings › Account.' },
    { for: 'engineer', text: 'New People page: everyone with an account, who they’re with, who’s not on an artist yet. Verify them or add them to an artist in one tap.' },
  ] },
  { id: 'tab-you', date: '2026-10-29', title: 'Your picture in the tab bar', items: [
    { for: 'all', text: 'On phones the last tab is your picture (“You”). Tap it for your card, Settings, the rest of the menu and Sign out.' },
  ] },
  { id: 'settings-tabs', date: '2026-10-29', title: 'Settings, in tabs', items: [
    { for: 'all', text: 'Click your name in the sidebar (or More on your phone) for Settings: Profile, Notifications and Security, each on its own tab.' },
    { for: 'engineer', text: 'A Studio tab holds the daily check, email invites, engineers and the login screen.' },
  ] },
  { id: 'imessage-preview', date: '2026-10-29', title: 'iMessage previews show the cover', items: [
    { for: 'all', text: 'Share link previews now use the cover art itself and read “Artist – Song” (or project).' },
  ] },
  { id: 'tap-fix', date: '2026-10-29', title: 'Phones stay responsive while playing', items: [
    { for: 'all', text: 'Fixed share links on phones not responding to taps after pressing play. The app player is lighter on phones too.' },
  ] },
  { id: 'side-me', date: '2026-10-29', title: 'You, in the sidebar', items: [
    { for: 'all', text: 'The bottom of the sidebar shows your picture, name, email and role, with Your profile, Security and Sign out lined up under it.' },
  ] },
  { id: 'notifications', date: '2026-10-29', title: 'Notifications', items: [
    { for: 'all', text: 'A bell at the top shows what’s new: listens, notes, approvals, new mixes and updates.' },
    { for: 'all', text: 'Pick what you hear about, in the app and by email, in Security › Notifications.' },
  ] },
  { id: 'note-box-v3', date: '2026-10-29', title: 'Better note box', items: [
    { for: 'all', text: 'Notes can be “At a moment” or a “General note”. Fix the time with −5s / +5s, Now, or tap it to type one.' },
    { for: 'all', text: 'Smoother on phones: the player makes room above the keyboard instead of jumping.' },
  ] },
  { id: 'share-popout', date: '2026-10-29', title: 'Share link player pops out', items: [
    { for: 'all', text: 'On share links, tap the mini player (or a song’s comment icon) and the full player pops out like in the app: big cover, waveform with comments, controls, a note box, and Notes / Progress / Details.' },
  ] },
  { id: 'comment-from-player', date: '2026-10-29', title: 'Comment from the player', items: [
    { for: 'all', text: 'On share links, tap the comment icon next to any song (or Comment under the waveform): the song plays and the mini player opens a note box at that moment. Works on phones and computers.' },
  ] },
  { id: 'mini-comment', date: '2026-10-29', title: 'Comment from the mini player', items: [
    { for: 'all', text: 'On phones, share link mini players have a comment button: leave a note at that exact moment without scrolling down.' },
  ] },
  { id: 'long-projects', date: '2026-10-29', title: 'Long projects on share links', items: [
    { for: 'all', text: 'On a computer the cover stays at the top next to the title. Projects with lots of songs show the first few (Show all to see the rest), so comments stay close.' },
  ] },
  { id: 'hover-play', date: '2026-10-29', title: 'Track numbers work like a player', items: [
    { for: 'all', text: 'Hover a song number to play it; the playing song shows a pause button. On share links and in the app.' },
    { for: 'all', text: 'Share links on a computer are roomier, with the CTRL ROOM logo in the top-left corner and Progress / Details centered.' },
  ] },
  { id: 'share-layout', date: '2026-10-29', title: 'Share link layout', items: [
    { for: 'all', text: 'On share links the song list sits right under the waveform, then comments, then Progress and Details.' },
  ] },
  { id: 'progress-details-v2', date: '2026-10-29', title: 'Better Progress and Details', items: [
    { for: 'all', text: 'Progress says where the song is at (“Ready for you to review”, step 3 of 4) with a 4-part bar and dated steps. Details is a clean list. Share link songs show a Final tag once approved.' },
  ] },
  { id: 'tabs-underline', date: '2026-10-29', title: 'Cleaner tabs', items: [
    { for: 'all', text: 'Tabs under the player are simple text tabs with a yellow underline on the one you’re on.' },
    { for: 'all', text: 'On phones, the share link mini player appears as soon as the cover scrolls away. Computers don’t show it.' },
  ] },
  { id: 'tabs-mini', date: '2026-10-29', title: 'Nicer tabs, mini player on share links', items: [
    { for: 'all', text: 'The tabs under the player are roomier, with a lit yellow tab for the one you’re on. “Up next” is now “Playlist”.' },
    { for: 'all', text: 'On share links, scroll down and a mini player sticks to the bottom with play / pause and next.' },
  ] },
  { id: 'share-tabs', date: '2026-10-29', title: 'Progress and details on share links', items: [
    { for: 'all', text: 'Share links have Songs, Progress and Details tabs under the player, like the app.' },
  ] },
  { id: 'ctrl-room-app-links', date: '2026-10-29', title: 'Links use ctrl-room.app', items: [
    { for: 'all', text: 'Share links, invites and emails always use ctrl-room.app now, never the old Vercel address.' },
  ] },
  { id: 'wave-comments', date: '2026-10-29', title: 'Comments on the waveform', items: [
    { for: 'all', text: 'Like SoundCloud: every note shows as a little dot under the waveform in the player, and as the song plays past it, the comment pops up. Tap a dot to jump there.' },
    { for: 'all', text: 'Share links on phones show the cover and a play button again.' },
  ] },
  { id: 'mobile-cover-pause', date: '2026-10-29', title: 'Phone fixes', items: [
    { for: 'all', text: 'The project cover always shows on phones, and the song that’s playing has a yellow pause / play button right in the list.' },
  ] },
  { id: 'player-deck', date: '2026-10-29', title: 'More in the player', items: [
    { for: 'all', text: 'At the bottom of the player: Up next, Notes (tap one to jump to that moment), Progress and Details (version, length, BPM, key, format).' },
    { for: 'all', text: 'The Comment button and note box are quieter and blend in.' },
  ] },
  { id: 'select-approve', date: '2026-10-29', title: 'Select songs: approve all at once', items: [
    { for: 'all', text: 'Tap Select above the songs, pick some (or Select all) and Approve them in one go.' },
    { for: 'engineer', text: 'Select also lets you delete several songs at once.' },
  ] },
  { id: 'panel-close', date: '2026-10-29', title: 'Easy to close', items: [
    { for: 'engineer', text: 'Windows from the + menu (Client access, Invoices, Edit details) have an ✕, and close when you click anywhere else or press Esc.' },
  ] },
  { id: 'drag-stack', date: '2026-10-29', title: 'Drag mixes in, stack versions', items: [
    { for: 'engineer', text: 'Drag mix files anywhere on a project and they go to the matching songs. Drop one right on a song and it becomes that song’s next version.' },
    { for: 'engineer', text: 'The + menu is simpler: “Add files / mixes” replaces Add a song (new songs are made from the file name).' },
  ] },
  { id: 'link-previews', date: '2026-10-29', title: 'Share links look good in messages', items: [
    { for: 'all', text: 'Share links show a preview card in iMessage, Instagram, WhatsApp and Slack: the cover art, song or project name, the artist and who mixed it.' },
    { for: 'engineer', text: 'The switches in Share (and Invoices) line up.' },
  ] },
  { id: 'add-mixes-straight-in', date: '2026-10-29', title: 'Add mixes goes straight in', items: [
    { for: 'engineer', text: '+ › Add mixes opens your files right away. Every file you pick goes straight into the project and the timeline updates on its own. Keep adding with “+ Add more”.' },
    { for: 'engineer', text: 'Emailing the client is a separate tap afterwards (“Email the client”), wherever you add mixes.' },
  ] },
  { id: 'case-addmixes', date: '2026-10-29', title: 'Title styles when adding mixes', items: [
    { for: 'engineer', text: 'Add mixes to an existing project and new song titles get the AA / Aa / A. / aa buttons (and “Style every new title”). Renaming a song from the tracklist has them too.' },
  ] },
  { id: 'email-updates', date: '2026-10-29', title: 'Updates by email', items: [
    { for: 'all', text: 'Mix-ready and progress updates now go out by email (to the project contact and the artist’s team), with a Listen button. Reply to reach your engineer.' },
    { for: 'engineer', text: 'Your alerts (new Portal files, sign-ups, paid invoices, unusual listening, the daily check) come by email too.' },
  ] },
  { id: 'lock-screen', date: '2026-10-29', title: 'Lock screen player', items: [
    { for: 'all', text: 'Lock your iPhone while listening and the lock screen shows the cover art, song, artist and version, with play, pause, skip and scrubbing. Works in Control Center, with AirPods and on share links too.' },
  ] },
  { id: 'share-icon', date: '2026-10-29', title: 'Cleaner share button', items: [
    { for: 'all', text: 'Share is now just the share icon, and project titles sit dead center on phones.' },
  ] },
  { id: 'centered-mobile', date: '2026-10-29', title: 'Centered on phones, artist under the title', items: [
    { for: 'all', text: 'On phones the project page is centered: cover, title, artist, details, credit, and the play / share / + buttons in one tidy row.' },
    { for: 'all', text: 'The artist’s name sits right under the project or song title.' },
  ] },
  { id: 'alignment', date: '2026-10-29', title: 'Everything lines up', items: [
    { for: 'all', text: 'Tidied spacing across the app: section headings, side-by-side columns, list rows and project cards all line up on phone and computer.' },
  ] },
  { id: 'no-type', date: '2026-10-29', title: 'Simpler project info', items: [
    { for: 'all', text: 'Projects just show how many songs and how many are approved. No more Single / EP / Album labels.' },
  ] },
  { id: 'artist-pics', date: '2026-10-29', title: 'Artist pictures by their names', items: [
    { for: 'all', text: 'Artist names show their little Spotify picture on projects, songs, the player and Home. Tap the name to open their artist page.' },
  ] },
  { id: 'notes-inline', date: '2026-10-29', title: 'Notes without covering the screen', items: [
    { for: 'all', text: 'Tap Comment in the player: the cover shrinks, the waveform moves up with a yellow pin at your spot, and the note box sits right under it.' },
    { for: 'all', text: 'Project covers sit centered on phones, and the “Mixed by” credit is a little smaller.' },
    { for: 'engineer', text: 'Artist names from Spotify come through exactly as Spotify has them.' },
  ] },
  { id: 'portal-receipt', date: '2026-10-29', title: 'Files received emails', items: [
    { for: 'all', text: 'After sending files through the Portal (sendfileshere.com), you get a “Files received ✓” email listing what came through. Reply to it to reach your engineer.' },
  ] },
  { id: 'credit-card', date: '2026-10-29', title: 'Get to know your engineer', items: [
    { for: 'all', text: 'Hover (or tap on your phone) “Mixed by …” to see the engineer’s photo, what they do, their bio and Instagram.' },
  ] },
  { id: 'yellow-seal', date: '2026-10-29', title: 'A cleaner verified seal', items: [
    { for: 'all', text: 'The verified check is a crisp rosette seal in CTRL ROOM yellow, the same everywhere it shows.' },
  ] },
  { id: 'waiting-grouped', date: '2026-10-29', title: 'Waiting on clients, by project', items: [
    { for: 'engineer', text: 'When several songs from one project are waiting on the client, Home shows the project once (“all 4 songs”) instead of every song.' },
  ] },
  { id: 'profile-photo', date: '2026-10-29', title: 'Profile pictures', items: [
    { for: 'engineer', text: 'Upload a profile picture on Your profile (tap your circle), or type your Instagram username to use your Instagram picture.' },
  ] },
  { id: 'engineer-profiles', date: '2026-10-29', title: 'Engineer profiles and credits', items: [
    { for: 'engineer', text: 'Set up Your profile (sidebar, or More on your phone): full name, display name and what you do. Projects show “Mixed & mastered by …”, with a blue check once your email is verified.' },
    { for: 'engineer', text: 'Pick which engineer is credited on a project in Edit details.' },
    { for: 'all', text: 'Projects, songs, the player and share links show who mixed them.' },
  ] },
  { id: 'spotify-wins', date: '2026-10-29', title: 'Spotify sets the artist name and bio', items: [
    { for: 'engineer', text: 'Pull from Spotify now renames the artist everywhere to their Spotify name (projects, team, Portal), and fills in the Spotify bio.' },
    { for: 'all', text: 'The record’s tone arm is gone from song pages.' },
  ] },
  { id: 'invite-only-engineers', date: '2026-10-29', title: 'Engineers are invite-only', items: [
    { for: 'engineer', text: 'Sign up is for artists and their teams only. Engineer access only comes from Security › Engineers, which now emails them an invite.' },
  ] },
  { id: 'deadline-signups', date: '2026-10-29', title: 'Final deadlines and sign-up alerts', items: [
    { for: 'engineer', text: 'Give a project a final deadline: tap “Add a final deadline” under its title (or in Edit details / New project). It counts down, turns yellow close to the date and red when late.' },
    { for: 'engineer', text: 'You get an email (and a text, if texting is set up) when someone signs up or accepts an invite.' },
  ] },
  { id: 'smooth-notes', date: '2026-10-29', title: 'Smoother notes on phones', items: [
    { for: 'all', text: 'Adding a note is a small bar that slides up above the keyboard: the time on the left (tap it to set it to now), your note, and a send button. The player stays in view.' },
  ] },
  { id: 'plus-folders', date: '2026-10-29', title: 'One + for everything, and folders', items: [
    { for: 'engineer', text: 'A + next to Projects in the sidebar makes a new project or a new folder. Name folders, drag projects into them, or right-click a project › Move to folder.' },
    { for: 'engineer', text: 'On a project, one + button holds Add mixes, Add a song, Client access, Invoices and Edit details, so the page stays clean.' },
  ] },
  { id: 'mfa-layout', date: '2026-10-29', title: 'Cleaner two-step check on phones', items: [
    { for: 'all', text: 'The two-step code screen is one tidy column: a big code box, Remember this device, and a full-width Continue button.' },
  ] },
  { id: 'title-style-artist-pick', date: '2026-10-29', title: 'Pick the artist, style the title', items: [
    { for: 'engineer', text: 'New project, Edit details and the upload drop box let you pick an artist you already have, or “+ New artist…”.' },
    { for: 'engineer', text: 'Title boxes have AA / Aa / A. / aa buttons: ALL CAPS, Title Case, first letter only, or lowercase. Drops can style every title at once.' },
    { for: 'all', text: 'Song and project titles now show exactly as they’re written, instead of always in capitals.' },
  ] },
  { id: 'remember-device', date: '2026-10-29', title: 'Remember this device', items: [
    { for: 'all', text: 'Tick “Remember this device” on the two-step check and that browser or the Mac app skips the code for 30 days. Forget them all under Security.' },
  ] },
  { id: 'invites-own-email', date: '2026-10-28', title: 'Invites that actually arrive, and delete artist', items: [
    { for: 'engineer', text: 'Invites now go out as a CTRL ROOM email of their own (set up under Security › Email invites). Until then, every invite gives you a link to copy, and you can add a phone number to text it.' },
    { for: 'engineer', text: 'Send invite again from any artist’s Team list.' },
    { for: 'engineer', text: 'Delete an artist from the bottom of their page. Keep their projects archived, or delete everything.' },
  ] },
  { id: 'verify-downloads-receipts', date: '2026-10-28', title: 'Verify people, downloads switch, receipts', items: [
    { for: 'engineer', text: 'Verify anyone yourself: “Mark them verified” when adding an artist, or tap Verify next to anyone on a team. No account yet? They get an invite email too.' },
    { for: 'engineer', text: '“Full access” gives a team everything (listen, comment, approve, cover, order, titles) except downloads. Switch on Allow downloads per project under Client access.' },
    { for: 'all', text: 'Artist pages pull the bio from Spotify more reliably, and from Wikipedia when Spotify has none.' },
    { for: 'engineer', text: 'Invoices show Pending payment or Paid. Once paid, upload the PDF receipt and the client can open it from the project.' },
    { for: 'client', text: 'Paid invoices show a Receipt (PDF) button for your records.' },
  ] },
  { id: 'verified-badges', date: '2026-10-28', title: 'Verified badges', items: [
    { for: 'engineer', text: 'Artists and team members show a blue ✓ Verified badge once they’ve signed up with their email and confirmed it. You can also see who’s been invited but hasn’t joined yet.' },
    { for: 'client', text: 'Your account shows ✓ Verified once your email is confirmed.' },
    { for: 'engineer', text: 'Fixed “Only engineers can add artists” showing up for engineers.' },
  ] },
  { id: 'add-artist-invite', date: '2026-10-28', title: 'Add artists and invite them', items: [
    { for: 'engineer', text: 'On Artists, tap “+ Add artist”: type the name and their email, and CTRL ROOM adds them and emails an invite to join.' },
    { for: 'client', text: 'Invited? Open the email, set your name and password, and you’re in.' },
  ] },
  { id: 'apple-style-tracklist', date: '2026-10-28', title: 'Tap a song to play it', items: [
    { for: 'all', text: 'Like an album in Apple Music: tap any song in a project to play it. No need to open its page.' },
    { for: 'all', text: 'Each song has a comment button and a ⋯ menu with play, add a comment, versions, share and More info (BPM, key, length, format).' },
    { for: 'all', text: 'Comments open from the player in a box that stays above your phone keyboard. Press Send/Enter to post.' },
    { for: 'engineer', text: 'Deliver new versions and Add a demo now live in the ⋯ menu, on the tracklist and on the song page.' },
  ] },
  { id: 'client-mobile-simple', date: '2026-10-28', title: 'A simpler client view on phones', items: [
    { for: 'client', text: 'On your phone, projects and songs show just what you need: the cover, play, your songs and versions, notes, and approve.' },
  ] },
  { id: 'cover-click', date: '2026-10-28', title: 'Click the cover to change it', items: [
    { for: 'engineer', text: 'The Shuffle and Upload image buttons are gone from the cover. Click the cover art for a small menu: upload new, shuffle, or remove.' },
    { for: 'all', text: 'On phones, covers stay still. Only the round mini player cover spins.' },
  ] },
  { id: 'desk-tidy', date: '2026-10-28', title: 'Record, renaming and deleting', items: [
    { for: 'all', text: 'On the computer the record now slides out to the left of the cover, away from the title.' },
    { for: 'engineer', text: 'Renaming a title or song keeps the same text size while you type.' },
    { for: 'engineer', text: 'Deleting a project from the sidebar just asks once. Press Enter or OK, no typing DELETE.' },
  ] },
  { id: 'mobile-player-swipe', date: '2026-10-28', title: 'Phone player: swipe down, less spinning', items: [
    { for: 'all', text: 'Swipe down on the full player to close it, no need to reach the button at the top.' },
    { for: 'all', text: 'On phones only the small round mini player spins while it plays. The big cover stays still and square.' },
    { for: 'all', text: 'A tidier mini player on phones that sits neatly above the tabs, and the More menu no longer lists projects.' },
  ] },
  {
    id: '2026-10-28-mobile-clean',
    date: '2026-10-28',
    title: 'Cleaner on phones',
    items: [
      { for: 'all', text: 'Pages use the full width of your phone again.' },
      { for: 'all', text: 'Swipe through your projects on Home.' },
      { for: 'all', text: 'A simple ‹ Back button up top instead of the long path.' },
      { for: 'all', text: 'Song pages on phones are simpler, with a still cover and just the essentials.' },
    ],
  },
  {
    id: '2026-10-28-fix-missing',
    date: '2026-10-28',
    title: 'Fixed: songs not showing',
    items: [
      { for: 'all', text: 'Projects and songs that seemed to disappear are back. They were never deleted, the app just couldn’t load them.' },
    ],
  },
  {
    id: '2026-10-28-ctxmenu',
    date: '2026-10-28',
    title: 'Right-click projects',
    items: [
      { for: 'engineer', text: 'Right-click a project in the sidebar to open, archive or delete it. Archived projects sit in their own list where you can restore them.' },
    ],
  },
  {
    id: '2026-10-28-engineers',
    date: '2026-10-28',
    title: 'Add an engineer',
    items: [
      { for: 'engineer', text: 'Add an assistant or co-engineer in Security › Engineers. They get full engineer access.' },
      { for: 'client', text: 'The Portal now says “Send your files”.' },
    ],
  },
  {
    id: '2026-10-28-speed',
    date: '2026-10-28',
    title: 'Smoother and quicker',
    items: [
      { for: 'all', text: 'The sign-in covers move more smoothly, load faster, and fill the whole screen on phones.' },
    ],
  },
  {
    id: '2026-10-28-enter',
    date: '2026-10-28',
    title: 'Come on in',
    items: [
      { for: 'all', text: 'Loading shows the CTRL ROOM logo filling up from left to right as your projects come in.' },
      { for: 'all', text: 'The arthouse wordmark sits at the very bottom of every page.' },
    ],
  },
  {
    id: '2026-10-28-drift',
    date: '2026-10-28',
    title: 'A sign-in page with some life',
    items: [
      { for: 'all', text: 'Album covers drift slowly left and right behind the sign-in page, like film strips. Tap one to open it on Apple Music.' },
      { for: 'engineer', text: 'Pick the playlist in Security › Sign-in page covers.' },
    ],
  },
  {
    id: '2026-10-28-mobile-tabs',
    date: '2026-10-28',
    title: 'Better on your phone',
    items: [
      { for: 'all', text: 'Tabs along the bottom on phones, plus More for everything else: your projects, What’s new, Security, and Sign out.' },
      { for: 'all', text: 'Tidier phone layout: fields don’t zoom in when you tap them, buttons are bigger, and the player sits neatly above the tabs.' },
    ],
  },
  {
    id: '2026-10-28-columns',
    date: '2026-10-28',
    title: 'Choose your columns',
    items: [
      { for: 'all', text: 'Pick what the tracklist shows with the Columns menu: Version, Length, Format, BPM and Key by default. It’s saved to your account.' },
      { for: 'engineer', text: 'Move songs up and down with the arrows on each row, or drag them. Artist admins can too.' },
      { for: 'all', text: 'Song pages list versions the same clean way as projects.' },
    ],
  },
  {
    id: '2026-10-28-mobile-player',
    date: '2026-10-28',
    title: 'A phone player that feels like Apple Music',
    items: [
      { for: 'all', text: 'On your phone, Now Playing opens full screen with a still cover, big controls, time left, and 15-second skips.' },
      { for: 'all', text: 'Tap the comment button to leave a note pinned to the exact moment you’re hearing.' },
      { for: 'client', text: 'The Portal is simpler: just drop your files. The song name, BPM and key come from your reference track.' },
    ],
  },
  {
    id: '2026-10-28-cal-projects',
    date: '2026-10-28',
    title: 'Projects on the calendar, Nerd stuff, prep guide',
    items: [
      { for: 'engineer', text: 'Drag a project from the tray under the calendar onto a day to set when it’s due. Drag it back to clear the date. It shows in Apple or Google Calendar too.' },
      { for: 'engineer', text: 'Projects show just songs and total time up top. Loudness spread, peaks, formats, tempo and keys live under “Nerd stuff” at the bottom.' },
      { for: 'client', text: '“How to prep your files” on the Portal opens a step-by-step guide in its own tab.' },
    ],
  },
  {
    id: '2026-10-28-admins',
    date: '2026-10-28',
    title: 'Artist admins and the active version',
    items: [
      { for: 'engineer', text: 'Make anyone on an artist’s Team an Admin. They can change cover art, track order, titles and the active version.' },
      { for: 'all', text: 'Drag songs to reorder a project’s tracklist (engineer and admins).' },
      { for: 'all', text: 'Pick the active version of a song in its version stack (⋯ › Make active version). It’s what plays first and what share links use.' },
    ],
  },
  {
    id: '2026-10-28-comments',
    date: '2026-10-28',
    title: 'Comments you can talk back to',
    items: [
      { for: 'all', text: 'Reply to any comment, and react with 🔥 ❤️ 👏 and more.' },
      { for: 'all', text: 'Comments can cover a stretch of the song, like 0:35 – 0:52. Tap a time to jump there.' },
      { for: 'all', text: 'Everyone on the project, including the artist’s team, can comment and react.' },
      { for: 'engineer', text: 'Turn on “Comments on the link” in Share so people with a share link can comment too. It’s off by default.' },
    ],
  },
  {
    id: '2026-10-28-stacks',
    date: '2026-10-28',
    title: 'Version stacks',
    items: [
      { for: 'all', text: 'Tap the stack icon on any song in a project to see all its versions right there. Each one shows its notes count, and you can click to play it.' },
      { for: 'engineer', text: 'Hover a version’s name or its v-number and click to rename it. + Add Version and Delete are right in the stack.' },
    ],
  },
  {
    id: '2026-10-28-invoices',
    date: '2026-10-28',
    title: 'Invoices',
    items: [
      { for: 'engineer', text: 'Attach an Invoice2go (or any) invoice to a project. It stays private until you switch on “Show to client”, and “Let them know” texts them the link.' },
      { for: 'engineer', text: '“Lock until paid” pauses the client’s listening and share links until the invoice is marked paid. You can mark it paid by hand, or automatically with Zapier.' },
      { for: 'engineer', text: 'Unpaid invoices show on Home with the total.' },
      { for: 'client', text: 'When your engineer shares an invoice, you’ll see it on your project with a View & pay button.' },
    ],
  },
  {
    id: '2026-10-28-lossless',
    date: '2026-10-28',
    title: 'Lossless and Hi-Res Lossless',
    items: [
      { for: 'all', text: 'Mixes delivered as WAV, AIFF or FLAC show a Lossless badge. Above 48 kHz they show Hi-Res Lossless, with the exact bit depth and sample rate in the player.' },
      { for: 'all', text: 'You’ll see the badge in the mini player, Now Playing, the song page, the version list and share links.' },
      { for: 'engineer', text: 'The tracklist’s format column shows Lossless, Hi-Res or MP3 at a glance, and you get a heads-up when you deliver a compressed file.' },
    ],
  },
  {
    id: '2026-10-28-insights',
    date: '2026-10-28',
    title: 'Insights and leak alerts',
    items: [
      { for: 'engineer', text: 'Insights: your latest listen, plays this week for each song, and quick totals.' },
      { for: 'engineer', text: 'Leak alerts: a sudden run of plays, a listen from a new place, or a link spreading too far gets flagged, with a text to you right away. Shut the link down or reset it in one tap.' },
      { for: 'all', text: 'A new page explains how CTRL ROOM protects your music. It’s linked from sign-in.' },
    ],
  },
  {
    id: '2026-10-28-quick-edits',
    date: '2026-10-28',
    title: 'Quicker edits on the song page',
    items: [
      { for: 'engineer', text: 'The version picker sits on the waveform. Hover a version name and click to rename it (v2.1, Demo and so on).' },
      { for: 'engineer', text: 'BPM and key are at the top of the song. Click to fix them.' },
      { for: 'engineer', text: 'The listen map moved to the Listening tab, with one for each version.' },
    ],
  },
  {
    id: '2026-10-28-security',
    date: '2026-10-28',
    title: 'Security and automatic measuring',
    items: [
      { for: 'all', text: 'Two-step verification: turn it on in Security (under your email in the sidebar) to need a code from your authenticator app when you sign in.' },
      { for: 'client', text: 'New accounts confirm their email once before projects unlock, so no one can sign up as you.' },
      { for: 'engineer', text: 'Confirm a client yourself from the artist’s Team list.' },
      { for: 'engineer', text: 'LUFS, peak, format, BPM and key are measured by themselves when mixes go up. Older mixes get measured in the background when you open the project.' },
      { for: 'engineer', text: 'A daily check of the database, music storage, Dropbox and texting, with a text to you if something breaks.' },
      { for: 'all', text: 'Tighter protection: shorter play links, request limits, and browser security headers.' },
      { for: 'all', text: 'A/B is replaced by a version dropdown by the waveform. Every version shows its own little waveform so you can see the differences. Switching keeps your spot, and X jumps back.' },
    ],
  },
  {
    id: '2026-10-28-demo',
    date: '2026-10-28',
    title: 'Compare every mix to the demo',
    items: [
      { for: 'all', text: 'Songs can have a Demo: the starting point, shown before v1 on the timeline.' },
      { for: 'all', text: 'A/B starts as Demo vs the latest mix. “Compare to demo” sets it up any time, and X flips between them.' },
      { for: 'all', text: 'Add a demo from the song page with + Add demo.' },
      { for: 'client', text: 'Send a rough mix through the Portal and it becomes the song’s demo by itself.' },
      { for: 'engineer', text: 'A demo never counts as the latest mix, never asks for approval, and doesn’t change the v1, v2 numbering.' },
    ],
  },
  {
    id: '2026-10-28-art',
    date: '2026-10-28',
    title: 'Artwork that matches everywhere',
    items: [
      { for: 'all', text: 'Songs use their project’s cover everywhere: lists, the song page, the mini player, Now Playing and share links.' },
      { for: 'all', text: 'Change a cover and the player updates right away.' },
      { for: 'engineer', text: 'Want one song to look different? Shuffle or upload on that song’s cover. “Use project cover” switches it back.' },
    ],
  },
  {
    id: '2026-10-28-calendar',
    date: '2026-10-28',
    title: 'Calendar',
    items: [
      { for: 'engineer', text: 'A Calendar page with every song’s due date and every release. Drag a song to another day to move it.' },
      { for: 'engineer', text: '“Add to my calendar” puts due dates in Apple Calendar or Google Calendar, with a reminder the evening before, and keeps them updated.' },
      { for: 'engineer', text: 'Deliver several versions at once from a song page: pick or drop multiple files.' },
    ],
  },
  {
    id: '2026-10-28-portal-smart',
    date: '2026-10-28',
    title: 'The Portal fills itself in',
    items: [
      { for: 'client', text: 'Paste your Spotify artist link and your artist name, photo and bio come in for you.' },
      { for: 'client', text: 'Drop your files and the song name, BPM and key fill in by themselves. They’re read from the file names or detected from the audio, and you can change them.' },
      { for: 'client', text: 'Each song shows what you sent, like “14 stems · 2 vocals · rough mix”.' },
      { for: 'client', text: 'Add a “Need it by” date so your engineer knows your deadline.' },
      { for: 'client', text: 'Drop files anywhere on the Portal. Each folder becomes a song, and you get a little hype while you drag.' },
      { for: 'engineer', text: 'Deadlines from the Portal become each song’s due date on Home.' },
      { for: 'engineer', text: 'Portal inbox has an Archive, and client files now land in one Dropbox folder per artist.' },
    ],
  },
  {
    id: '2026-10-28-portal-simple',
    date: '2026-10-28',
    title: 'A simpler Portal',
    items: [
      { for: 'client', text: 'Starting a mix is quicker: just you and your songs. No project details to fill in.' },
      { for: 'client', text: 'Send up to 2 GB per upload. Big files go up in pieces and come out whole on the other side.' },
      { for: 'engineer', text: 'Portal projects are named for you (the song for a single, “Artist – 4 songs” for more). Rename them on the project page.' },
      { for: 'engineer', text: 'Dropbox now spots business team folders by itself and tells you if the Dropbox app needs Full Dropbox access.' },
    ],
  },
  {
    id: '2026-10-28-mac',
    date: '2026-10-28',
    title: 'CTRL ROOM for Mac, Dropbox, and a Portal domain',
    items: [
      { for: 'engineer', text: 'A real Mac app: drop mixes on the Dock icon, right-click a bounce › Open With › CTRL ROOM, or press ⌘U. Music keeps playing when you close the window. Get it from the sidebar.' },
      { for: 'engineer', text: 'Connect Dropbox with one button and pick the folder client files go into.' },
      { for: 'engineer', text: 'Dropbox Business works too: pick your business account when you connect, and use the shared team folders.' },
      { for: 'engineer', text: 'The Portal can live on its own domain, like sendfileshere.com.' },
    ],
  },
  {
    id: '2026-10-28-columns-teams',
    date: '2026-10-28',
    title: 'Track details, artist teams, cleaner names',
    items: [
      { for: 'engineer', text: 'Project tracklists now have columns: version, length, LUFS, peak, format and sample rate, BPM and key, with total runtime and the LUFS spread across the project.' },
      { for: 'engineer', text: 'Every new mix gets its loudness measured (integrated LUFS, EBU R128). Tap Measure on a project to fill in older mixes.' },
      { for: 'engineer', text: 'Artist teams: add the artist, manager or producer by email on the artist page. Everyone on the team can open and add to that artist’s projects, and no one else can.' },
      { for: 'all', text: 'Song names made from file names no longer have dashes or track numbers in them.' },
      { for: 'client', text: 'Project tracklists show each song’s length. In the Portal you can add to any project you’re on the team for.' },
    ],
  },
  {
    id: '2026-10-28-signup',
    date: '2026-10-28',
    title: 'Create an account',
    items: [
      { for: 'all', text: 'New sign-up page: create an account with your email and a password. You’re in right away, with no email to wait for.' },
      { for: 'client', text: 'Your name, artist, phone and Spotify link fill in for you when you start a mix in the Portal.' },
    ],
  },
  {
    id: '2026-10-28-share-artists',
    date: '2026-10-28',
    title: 'Share links and artist pages',
    items: [
      { for: 'all', text: 'Share a song or a whole project with a link. Anyone can listen, no account needed, and notes and other versions stay private.' },
      { for: 'engineer', text: 'Switch sharing on or off per project or per song, and reset a link to make the old one stop working. Plays from share links show up in Activity.' },
      { for: 'all', text: 'Artist pages: paste a Spotify artist link to bring in the name, photo, header and listeners, then add a bio or your own images.' },
      { for: 'client', text: 'Find your artist page in the sidebar, or add your Spotify link when you start a mix in the Portal.' },
      { for: 'engineer', text: 'Rename a project right on its page (tap ✎ by the title), and rename songs straight from the tracklist.' },
    ],
  },
  {
    id: '2026-10-27-now-playing',
    date: '2026-10-27',
    title: 'A pop-up player',
    items: [
      { for: 'all', text: 'Tap the mini player to pop open Now Playing: the spinning record, waveform and controls, right above it.' },
      { for: 'all', text: 'Flip between versions right in the player. It keeps your spot. Press X to A/B.' },
      { for: 'all', text: 'See what’s up next and jump to any song. Close with ⌄, Esc, or a tap outside.' },
    ],
  },
  {
    id: '2026-10-27-whats-new',
    date: '2026-10-27',
    title: 'Update alerts and a What’s new page',
    items: [
      { for: 'all', text: 'A pop-up lets you know when there’s a new version of CTRL ROOM. Tap Update to get it.' },
      { for: 'all', text: 'This page: every update to CTRL ROOM, newest first.' },
    ],
  },
  {
    id: '2026-10-27-player',
    date: '2026-10-27',
    title: 'A player that follows you',
    items: [
      { for: 'all', text: 'Music keeps playing while you move around the app, with a mini player at the bottom.' },
      { for: 'all', text: 'Play songs straight from a project’s tracklist without opening them.' },
      { for: 'all', text: 'The space bar plays and pauses from anywhere.' },
      { for: 'engineer', text: 'Hover any cover to shuffle it, upload your own artwork, or remove it.' },
    ],
  },
  {
    id: '2026-10-27-quality',
    date: '2026-10-27',
    title: 'Original-quality playback',
    items: [
      { for: 'all', text: 'Every mix plays exactly as uploaded: no compression, no limiting, no volume changes.' },
      { for: 'all', text: 'Each version shows its real format, like WAV · 24-bit · 48 kHz.' },
      { for: 'engineer', text: 'Rename any song by tapping ✎ next to its title.' },
    ],
  },
  {
    id: '2026-10-27-filenames',
    date: '2026-10-27',
    title: 'Smart file names',
    items: [
      { for: 'engineer', text: 'Drop mixes on Home and projects, songs and versions are created from the file names (“Artist - Song - Mix 2.wav”).' },
      { for: 'engineer', text: '“Mix 3”, “v2.1”, “Rev 4” become version labels; Instrumental, Clean and Radio Edit go in the version note.' },
      { for: 'client', text: 'In the Portal, a song’s title fills in from your file name if you leave it blank.' },
    ],
  },
  {
    id: '2026-10-27-launch',
    date: '2026-10-27',
    title: 'CTRL ROOM is live',
    items: [
      { for: 'all', text: 'Listen to every version, flip between them with A/B, and leave timestamp or general notes.' },
      { for: 'client', text: 'Approve a mix or request changes right from the song page.' },
      { for: 'client', text: 'Start a mix and send your files through the Portal.' },
      { for: 'engineer', text: 'Home with what’s due this week, Artists, the Portal inbox, listen tracking and texts to clients.' },
    ],
  },
];

export const latestId = CHANGELOG[0]?.id;
export const forRole = (eng) => CHANGELOG
  .map((e) => ({ ...e, items: e.items.filter((i) => i.for === 'all' || i.for === (eng ? 'engineer' : 'client')) }))
  .filter((e) => e.items.length);
