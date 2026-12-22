# fnet

[Open fnet](https://suriyavel-jpeg.github.io/fnet/) · [Practice](https://suriyavel-jpeg.github.io/fnet/#practice) · [Learn](https://suriyavel-jpeg.github.io/fnet/#learn)

Study mechanics, practice individual AAPT F=ma questions or sit a timed paper. The public site loads papers on demand. No account or file import is needed.

## Use the site

- For a quick start, open the [web app](https://suriyavel-jpeg.github.io/fnet/). If you built your own offline copy, open `fnet.html` in a recent desktop browser. Keep the file in the same location and export regular backups. Browser support for storage on local files varies.
- To use the source edition on Windows, extract this folder, stop your old local server and double-click `Start fnet.cmd`. This launcher uses Python 3. Keep the console open while studying. On other systems run `python3 tools/serve.py`.
- Use [localhost](http://localhost:8765/#learn) in the same browser profile as your earlier fnet. Opening the source edition’s `index.html` directly will block module and PDF loading in most browsers.

## Manage your progress

This edition keeps `fnet.v1` and the existing question identifiers. Progress is local to a browser profile and origin. A file opened from disk, localhost, 127.0.0.1 and GitHub Pages each have separate storage. No study history is in the source archive.

Under **More → Stats**, choose **Export progress** to save a private JSON copy for your records. The app no longer imports progress files.

**Reset memory** asks for confirmation before permanently clearing this browser’s study history, saved questions, notes, sketches and unfinished session. Exam time, practice settings and downloaded papers stay on the device.

## Study

The date below the exam label opens your local start setting. The default is the [AAPT 2027 window opening](https://aapt.org/physicsteam/2027/ImportantDates.cfm), February 9 at 18:00 UTC. Your proctor may set a different time. The clock appears only in the preceding three calendar months. You can change a hidden clock under **More → Stats → Exam time**.

Click topic names to select or remove them. All topics resets the selection. Drag both year handles, enter a count from 1 to 50 and choose your clock and feedback mode. A set draws without repeats, favoring unseen problems and previous misses. Full exam uses the original order and a silent 75-minute deadline. The stopwatch tracks time spent working in a question. Click **Pause** or press **P** to freeze the session clock and question time. Press **P** again or click **Resume** to continue. A running countdown continues when you leave the page unless you pause it first. **Practice** returns to setup and offers **Resume session**.

Use A–E or 1–5 to select an answer, Enter to check or advance, left/right to navigate, S to save, W for work, F for formulas and N for the next explanation step. Open **More → Error & saved** to revisit misses, including ones fixed on retries. Accuracy and the matrix use first attempts. Solved counts distinct problems answered correctly. Unanswered questions at submission are recorded as skips. The two universal-credit items are retained on full papers and omitted from mastery and the scored denominator. Practice uses points correct, without historical guessing penalties.

## Source and checks

- [AAPT Past Exams](https://www.aapt.org/physicsteam/PT-exams.cfm) is the source for the 23 papers from 2008 through 2026, including A and B forms in 2018, 2019, 2020 and 2022. Questions are rendered from the PDFs. The app indexes question positions, so repeated questions on different forms are counted separately.
- `data/index.json` stores source links, file hashes, zero-based crop coordinates, accepted letters, solution page links and topic assignments. The `exams/` cache is ignored by Git. The written explanations, topic classifications and figures are separate study aids. Open the AAPT solution link after step four to compare. Alternative answers are accepted for 2019 A #16, 2020 A #21, 2023 #15 and 2026 #17. See also [2019 results](https://www.aapt.org/physicsteam/2019/upload/2019_F_ma_results.pdf) for form B #17, and the 2020 A solution for #14.
- Chapter text is in `data/learn.json`. Motion is in `js/fig/`. Practice explanations are grouped by paper in `data/ex/`. `img/` contains the solution diagrams. The root contains KaTeX with embedded fonts in `math.js` and `math.css`, PDF.js in `pdf.min.mjs` and `pdf.worker.min.mjs`, and their licenses in `LICENSES.txt`.
- Run `node tools/check-math.cjs` to parse the lesson and practice math, captions and formula drawer with the bundled KaTeX renderer.
- Run `python tools/verify.py` to check file integrity. These checks do not establish the correctness of every solution. In Chromium the release checks rendered 575 crops, parsed solution math, decoded 347 SVGs, exercised controls across 33 figures and tested timers, retry history and progress transfer.
- Optional standalone export requires Python 3 and the esbuild CLI. Run `python tools/offline.py` with esbuild on PATH. The output is excluded from Git.


## Development and publishing

GitHub Pages serves the root of `main`. Edit `index.html`, `fnet.css`, the modules in `js/`, and the shared `data/` and `img/` directories here. The local Python server loads the editable modules directly.

Run `python3 tools/verify.py`, then `python3 tools/web.py` with esbuild 0.28.0 on PATH to regenerate `app.js`. Commit the bundle with the source changes. To export only the static website, pass an empty destination directory to the build script.

The server code in `reader/index.js` runs separately from Pages. It accepts exam IDs from the GitHub Pages origin and fetches only the matching AAPT file. The browser checks the file before saving it locally. The reader has no storage and receives no answers, notes or progress. Reader changes require a separate server deployment.

AAPT retains rights to the exam papers. This independent project is unaffiliated with AAPT. Keep PDFs, personal progress exports and standalone builds out of Git.
