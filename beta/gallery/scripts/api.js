// api.js

// Import necessary functions and elements from other modules.
import { showNoImageState, showNotFreeState, showLoadingState, clearVideoContainer, apodImage, apodTitle, apodDescription, currentMediaType, setDisplayedDate, shownDate, setCredit, setLoading, showToast } from './ui.js?v=44';
import { currentDate, setCurrentDate, normalizeDate, formatDate, LATEST_APOD_DATE } from './storage.js?v=44'; // Put date helpers in storage.js.



/**
 * Fetch and display Astronomy Picture of the Day (APOD) for a given date.
 *
 * @param {Date} utcdate - The date for which to fetch the APOD.
 * @param {boolean} isSearch - Indicates if the fetch is part of a search operation.
 * @returns {Promise<boolean>} - Returns true if the fetch and display are successful, otherwise false.
 */

// ---------------------------------------------------------------------------
// Local APOD archive (2007-01-01 onward), one JSON file per year in /data.
// NASA moved APOD to science.nasa.gov in 2026 and the API now hands back a NASA
// logo instead of the day's image, so the gallery reads from this archive first.
// ---------------------------------------------------------------------------
import {archiveEntry,fromArchive,textDays} from './archive.js?v=44';

import {raceImage,ready,previewSrc} from './sources.js';
export {thumbSrc} from './sources.js';

// Warm up the next few days in the direction you're browsing (and one the other
// way), one after another, so Previous / Next are usually already loaded.
let direction = -1;
export function setDirection(d) { direction = d < 0 ? -1 : 1; }
async function dayEntry(dateStr, offset) {
  const d = new Date(dateStr + 'T12:00:00'); d.setDate(d.getDate() + offset);
  return fromArchive(formatDate(d));
}
// Finds the next few days with a photo in one direction, skipping videos and gaps.
async function photoDays(dateStr, step, count) {
  const out = [];
  for (let off = step; out.length < count && Math.abs(off) <= 40; off += step) {
    const e = await dayEntry(dateStr, off);
    if (e && e.media_type === 'image' && /^https?:/.test(e.url || '') && !(await textDays).has(e.date)) out.push(e.url);
  }
  return out;
}
async function preloadNeighbors(dateStr) {
  const ahead = await photoDays(dateStr, direction, 3);
  const behind = await photoDays(dateStr, -direction, 1);
  for (const url of [ahead[0], behind[0], ahead[1], ahead[2]].filter(Boolean)) {
    if (shownDate() !== dateStr) return;   // they moved on; the new day starts its own warm-up
    await raceImage(url).catch(() => {});
  }
}

export async function fetchAndDisplayAPOD(utcdate, isSearch = false) {
  // Format the provided date to 'YYYY-MM-DD'.
  const formattedDate = formatDate(utcdate);

  console.log("Fetching APOD data for date:", formattedDate);

  // Show the loading state in the UI.
  showLoadingState();

  try {
    // Everything comes from the local archive (2007 onward), which a daily job
    // fills from science.nasa.gov. No NASA API key is used.
    const data = await fromArchive(formattedDate);
    if (!data) {
      // A date search for a day whose picture isn't free to use: say so, and
      // point to that day on NASA's own site.
      if (isSearch) { const e = await archiveEntry(formattedDate); if (e) { showNotFreeState(utcdate, e.c !== 'NA' || e.m !== 'image' ? '' : e.p === 1 ? 'people' : e.x === 1 || (await textDays).has(formattedDate) ? 'text' : ''); return true; } }
      throw new Error('Not in the archive.');
    }

    // Skip NASA's post-migration placeholder entries.
    if (!data || data.title === 'NASA Science' || /nasa-logo|nasa_logo/i.test(data.url || '')) {
      throw new Error('Placeholder entry, no APOD for this date.');
    }

    console.log("Fetched APOD data for date:", formattedDate, data);

    // Clear any existing video containers in the UI.
    clearVideoContainer();

    // Hide the APOD image element, initially.
    apodImage.style.display = 'none';

    // Check the media type of the APOD.
    if (data.media_type === 'image') {
      // Set the current media type to image.
      currentMediaType.type = 'image';

      // Set the source and alt text for the APOD image. NASA's old apod.nasa.gov
      // image server stopped answering reliably after the 2026 move to
      // science.nasa.gov, so fall back to the Internet Archive, then an image proxy.
      const forDate = formattedDate;
      // Soft blurred copy of the photo fills any empty space around it.
      const backdrop = document.getElementById('apod-backdrop');
      if (backdrop) {
        backdrop.style.backgroundImage = `url("${previewSrc(data.url)}")`;
        backdrop.style.display = '';
      }
      if (ready[data.url]) {
        // Already warmed up: show it straight away, no blur step.
        apodImage.classList.remove('preview');
        apodImage.onerror = null;
        apodImage.onload = () => apodImage.classList.add('loaded');
        apodImage.src = ready[data.url];
        if (apodImage.complete && apodImage.naturalWidth) apodImage.classList.add('loaded');
        setTimeout(() => preloadNeighbors(forDate), 0);
      } else {
        apodImage.classList.remove('loaded');
        apodImage.classList.add('preview');
        apodImage.onerror = null;
        apodImage.onload = () => apodImage.classList.add('loaded');
        apodImage.src = previewSrc(data.url);
        raceImage(data.url).then(src => {
          if (shownDate() !== forDate) return;      // moved on to another day
          apodImage.onload = () => { apodImage.classList.remove('preview'); apodImage.classList.add('loaded'); };
          apodImage.src = src;
          preloadNeighbors(forDate);
        }).catch(() => { apodImage.classList.remove('preview'); });
      }
      apodImage.alt = data.title;

      // Display the image in the UI.
      apodImage.style.display = 'block';
    } else if (data.media_type === 'video' && !isSearch) {
      // Browsing skips video days and goes on to the next photo.
      throw new Error('Video day, skipping.');
    } else if (data.media_type === 'video') {
      const backdrop = document.getElementById('apod-backdrop');
      if (backdrop) backdrop.style.display = 'none';
      // Set the current media type to video.
      currentMediaType.type = 'video';

      // Create and display the video container with the provided URL.
      createVideoContainer(data.url);
      setTimeout(() => preloadNeighbors(formattedDate), 0);
    } else {
      // Throw error if the media type is neither image nor video.
      throw new Error('No valid media for this date.');
    }

    // Update the APOD title, date, and description in the UI.
    apodTitle.textContent = data.title;
    setDisplayedDate(formattedDate);
    setCredit(data.copyright);
    apodDescription.textContent = data.explanation;
    setLoading(false);
    document.dispatchEvent(new CustomEvent('apod:shown', { detail: data }));

    return true; // Indicate a successful fetch and display.
  } catch (error) {
    // Log any errors encountered during the fetch.
    console.error("Error fetching APOD data:", error);

    // If the fetch was part of a search, show the "No Image" state.
    if (isSearch) showNoImageState(utcdate);

    return false; // Indicate a failed fetch or display.
  }
}

/**
 * Creates a video container with an embedded iframe for displaying videos.
 *
 * @param {string} url - The URL of the video to embed.
 */
function createVideoContainer(url) {
  // Create a div element to contain the video.
  const videoContainer = document.createElement('div');
  videoContainer.id = 'video-container';
  videoContainer.className = 'video-container';

  // Create an iframe element for the video.
  const videoElement = document.createElement('iframe');
  videoElement.src = url;
  videoElement.width = '100%'; // Set the iframe width to 100% of its container.
  videoElement.height = '100%'; // Set the iframe height to 100% of its container.
  videoElement.style.border = 'none';       // Remove the default border from the iframe.

  // Append the iframe to the video container.
  videoContainer.appendChild(videoElement);

  // Insert the video container into the DOM before the APOD image element.
  apodImage.parentNode.insertBefore(videoContainer, apodImage);
}

// Find the next eligible day before changing the picture. At either end
// of the archive, keep the current image visible, even after repeated swipes.
export async function neighbor(iso, days) {
  const day = new Date(iso+'T00:00:00');
  const today = normalizeDate(new Date(Math.min(Date.now(), LATEST_APOD_DATE.getTime())));
  while (Number.isFinite(day.getTime())) {
    day.setDate(day.getDate()+days);
    if (day < new Date(2007,0,1) || day > today) return null;
    const entry = await fromArchive(formatDate(day));
    if (entry && entry.title !== 'NASA Science' && !/nasa-logo|nasa_logo/i.test(entry.url)) return entry;
  }
  return null;
}
let navigation = Promise.resolve();
export function changeDate(days) {
  navigation = navigation.then(async () => {
    setDirection(days);
    const origin = currentDate.getTime();
    const entry = await neighbor(formatDate(currentDate),days);
    if (origin !== currentDate.getTime()) return;
    if (!entry) {
      showToast(days < 0 ? 'First available photo' : 'Latest available photo');
      return;
    }
    const day = new Date(entry.date+'T00:00:00');
    if (await fetchAndDisplayAPOD(day)) setCurrentDate(day);
  }).catch(() => showToast('Could not load the next photo.'));
  return navigation;
}
