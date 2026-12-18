# Curio 3.0.6: Session 2 — beginner's walkthrough

## 1. Keep your original Curio safe

1. In your currently installed Curio, open its library using the arrow in the popup.
2. Use **Export library** and save the JSON backup in Downloads.
3. Keep the original extension and folder until your backup is safely imported into the new one. Do not put this personal backup into your assignment repo.

## 2. Install the new extension (Mac)

1. Download the ZIP from ChatGPT. Open Finder > Downloads.
2. Double-click the ZIP. Open the extracted folder and find the folder named **curio**. It must contain manifest.json and popup.html.
3. Open Chrome. Type `chrome://extensions` into the address bar, press Return.
4. Enable **Developer mode** in the upper-right if it is off.
5. Click **Load unpacked**. Select the **curio** folder (the folder, not the ZIP).
6. Curio should appear with version **3.0.6**. Use the Chrome puzzle-piece menu and click the pin next to Curio.
7. Temporarily disable your older Curio extension using its toggle (do not uninstall it yet). Open the new Curio dashboard and use **Import backup** if you want your saved discoveries/planner back. Keep the backup private.
8. Open a normal public webpage and click Curio. Its local Gist should appear.

If you see an extension error, ensure you selected the folder with manifest.json directly. A Chrome internal settings page cannot be summarized.

## 3. Create your Gemini key

1. Go to https://aistudio.google.com/apikey and sign in with your Google account.
2. Accept terms if prompted. Create a key in a small personal test project.
3. Check model access, free-tier quota, usage and billing. You do not need to turn on paid billing just to try free-tier access if it is available. Keep the key private.
4. Copy the key. Never paste it into ChatGPT, GitHub, Slack, email, the ZIP, or a public recording. You only paste it into Curio's password field.
5. If a new key is not recognized immediately, wait about a minute and try again.

## 4. See real streaming and validated JSON

1. Open a public article (for example a Wikipedia page about a non-sensitive topic).
2. Click your new Curio icon.
3. Choose **Short**, **Key points**, or **Detailed**.
4. Expand **Cloud AI · Gemini**, choose Gemini 3.5 Flash-Lite first, and paste your key. Click Check connection; if it succeeds, proceed.
5. Click **Generate with Gemini**. Keep the popup open (up to 120 seconds per request). The status shows whether it is connecting, waiting for the model, or streaming. Watch **Live JSON** change as chunks arrive. Small responses sometimes arrive in only one or two chunks.
6. Once the model finishes, check the **Validated** status. Expand **View validated JSON** to see the overview and key points with source quotes.
   - Click **Download JSON** to save the validated reply as a timestamped .json file in Chrome Downloads, or **Copy JSON** to paste it elsewhere. Save before leaving the popup; closing it does not retain the response.
7. Click a key point to jump to/highlight the matching source on the page. Try **Save to Curio** and the library as before.
8. Choose the other model and click Generate again if you wish. Selecting a model or opening the popup alone does not send the page to Gemini.
9. If an invalid response arrives, the app displays a retry status and sends the error back once. If the second response fails, use the offline button. One temporary 503 error can trigger a separate same-model retry after a short wait. Other network or rate limit errors are reported.

The JSON schema is the contract: an object with a non-empty summary and 1–8 key points, each containing a point and supporting source quote. No extra fields are accepted. Validation checks the structure and that each quote exists in the submitted source. That does not guarantee every generated claim is semantically true; review the overview and points.

### If Gemini times out

- Click Check connection; it checks access to the selected model without generating a response or sending page text. A successful connection test does not prove the model has inference quota or that generation will be fast.
- Try Flash-Lite with a short public passage selected (at least 300 characters), then Generate.
- If the check itself times out, try a reliable network and check whether your network restricts the Gemini API.
- For quota errors, review usage and limits in Google AI Studio. Do not enable billing just to fix a timeout.
- If Gemini reports a streaming error, read the error code and message displayed by Curio. For 503/UNAVAILABLE or 500/INTERNAL, try the other model or wait before trying again. For 400/INVALID_ARGUMENT, record the error message (with the API key hidden); it may identify a request configuration problem. For 429/RESOURCE_EXHAUSTED, check usage and quota in the API project.
- If the check succeeds but generation still times out, the network connection may be working while Gemini generation is delayed; try another model or try later. Keep your API key private.

## 5. Demonstrate the retry without spending tokens

1. Expand the cloud panel and click **Run benchmark**.
2. Click **Test retry (mock)**. No key is needed.
3. Watch the deliberately invalid first reply get rejected, then the error is passed to a second mock request.
4. Look for PASS. This is a controlled demonstration of the error path, not a live model performance result. Do not count it in the comparison table.

## 6. Run the real two-model baseline test

1. On the benchmark tab, paste your API key again. It is not saved.
2. Select **Gemini 3.5 Flash-Lite** and **Gemini 3.1 Flash-Lite**, click **Quick live check**, and wait for both to pass. If one fails, select another and try again. These are separate live tests; only the full benchmark counts. Click **Run both models** and confirm that you want 20 planned tasks, with up to 60 calls if both retry types are needed. Check account usage before proceeding.
3. Wait for the progress bar to finish. Keep Chrome open. The models get identical synthetic passages and tasks.
4. Review the summary table: successes, valid JSON rates before/after retries, average latency, time to first token and estimated cost.
5. Expand individual task rows to inspect outputs. Failure rates may include API availability, timeouts or free-tier quota issues. Don't quietly drop failures; record what happened and rerun if needed.
6. Click **Download results.md**. Finder will show the file in Downloads. This submission package already includes the latest live results.md and the earlier results-v3.0.5.md for comparison. Preserve them; save any new runs separately. If the old Session 1 task set is supplied by your course, use it in place of the synthetic baseline before running.
7. Remember: costs are estimated using actual API-reported token usage and public paid rates. If usage is absent, the corresponding aggregate is Unknown. Free-tier actual billing can be zero.

## 7. Put the assignment into your repository

If you already have a GitHub repository for Session 1, keep its existing files intact. Upload the prepared session-2 folder beside them.

1. Sign in to https://github.com and open your existing repository on its default branch.
2. At the repository root, choose **Add file > Upload files**.
3. Drag the entire extracted session-2 folder into the upload area. Confirm every new file path starts with session-2/. Do not overwrite root-level files.
4. Enter a commit message such as `Session 2: Gemini streaming, validated JSON and live benchmark`.
5. Commit changes. If your default branch is protected, create a branch and open/merge a pull request instead. Open session-2/results.md and confirm the report shows the final live run.

Never commit an API key or personal Curio library backup.

## 8. Record and upload a short YouTube demo

Record only AFTER your live benchmark has run. Do not display the key, personal tabs, profile picture or confidential content. On a Mac, press Shift + Command + 5, choose Record Selected Portion, and select the relevant part of Chrome. Alternatively use a browser/screen recording app. Paste your key before recording or redact the field. Avoid showing it in DevTools, and remember that closing the popup clears it.

Suggested narration (about 60–90 seconds; adjust to your assignment time limit):

"Curio Gist originally summarized web pages locally. For Session 2, I added optional Gemini cloud AI without changing my knowledge library or planner. I choose one of two models and generate a summary. You can see the JSON stream into the popup in real time. Once the complete reply arrives, Curio validates its schema and checks that each source quote appears in the input. Only then does it render the summary. If validation fails, it retries once with the error message, as this controlled mock demonstrates. Finally, I tested both models on the same ten tasks and generated a comparison of success, JSON validity, latency and estimated cost. My actual results are in the repository."

Show:
- 0–10 sec: original local Gist and public page.
- 10–35 sec: Gemini choice, generation/streaming, validated JSON, click a point.
- 35–50 sec: mock retry test; label it as mock.
- 50–75 sec: your actual benchmark table and results.md in GitHub.
- End: Curio branding.

1. Stop the recording and review the finished video, especially for sensitive data.
2. Open https://studio.youtube.com; choose Create > Upload videos.
3. Select your recorded MP4, add the title **Curio Gist | Session 2 — Streaming & Structured AI** and a brief description.
4. Use Unlisted visibility if your course allows it; complete the audience and upload checks, then save/publish. Copy the video link.
5. Enter the video link in the LMS along with your repository link if required. Verify the link plays from a private/incognito tab.
6. Optional: share the post on LinkedIn/X after removing any information you do not want public.

## 9. Submit only verified results

- Updated Curio 3.0.6 source in your repository
- Actual results.md from the live benchmark
- README explaining the solution
- Short video link submitted to your course LMS

The included mock logic tests are separate from live performance testing. The new package does not contain an API key or fabricated benchmark numbers.
