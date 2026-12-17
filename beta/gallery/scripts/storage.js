import {pickKey,read,slotOpen} from '/space-game/beta/collection.js';
// storage.js

// Export the current date, initialized to the current date and time.
// The gallery browses a local archive (2007 onward), one JSON file per year in
// /data. A daily job (tools/update-archive.py) adds each new APOD from
// science.nasa.gov and moves this date forward.
export const LATEST_APOD_DATE = new Date();
// Open on the most recent day in the archive.
function startDate() {
  return new Date(LATEST_APOD_DATE.getTime());
}
export let currentDate = startDate();

// Retrieve liked images from localStorage or initialize as an empty array if not present.
let likedImages = JSON.parse(localStorage.getItem('likedImages')) || [];

/**
 * Saves the current list of liked images to localStorage.
 */
export function saveLikedImages() {
  localStorage.setItem('likedImages', JSON.stringify(likedImages));
}

/**
 * Retrieves the list of liked images.
 *
 * @returns {Array} - The array of liked images.
 */
export function getLikedImages() {
  return likedImages;
}

/**
 * Sets the list of liked images and saves it to localStorage.
 *
 * @param {Array} images - The array of images to set as liked.
 */
export function setLikedImages(images) {
  likedImages = images;
  saveLikedImages();
}

/* -----------------------------------------------------------------------------
   Date Helper Functions
----------------------------------------------------------------------------- */

/**
 * Formats a Date object into a string with the format 'YYYY-MM-DD'.
 *
 * @param {Date} date - The date to format.
 * @returns {string} - The formatted date string.
 */
export function formatDate(date) {
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}

/**
 * Normalizes a Date object by setting its time to midnight (00:00:00).
 *
 * @param {Date} date - The date to normalize.
 * @returns {Date} - The normalized date object.
 */
export function normalizeDate(date) {
  const normalized = new Date(date);
  normalized.setHours(0, 0, 0, 0);
  return normalized;
}

/* -----------------------------------------------------------------------------
   Background Management Functions
----------------------------------------------------------------------------- */

/**
 * Saves a background image associated with a specific level to localStorage.
 *
 * @param {string} level - The level identifier (e.g., 'level1').
 * @param {string} date - The date string associated with the background image.
 */
export function saveBackground(level, date) {
  const n=Number(level.replace('level',''));
  if(!slotOpen(n) || !/^\d{4}-\d{2}-\d{2}$/.test(date))return false;
  try {
    localStorage.setItem(pickKey,JSON.stringify({...read(pickKey),[n]:date}));
    return true;
  } catch {return false}
}
export function getBackgrounds() {
  return Object.fromEntries(Object.entries(read(pickKey)).filter(([n])=>slotOpen(Number(n))).map(([n,id])=>['level'+n,id]));
}

/**
 * Sets the current date state.
 *
 * @param {Date} date - The date to set as the current date.
 */
export function setCurrentDate(date) {
  currentDate = date;
}
