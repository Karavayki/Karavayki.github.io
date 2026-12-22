// Everything about you that the site shows lives in this one file.
// Edit the words here; the pages pick them up on the next build.

export const site = {
  // Your name, shown large at the top and in the browser tab.
  name: 'Andrei Kuznetsov',

  // One or two short sentences under your name. Plain text.
  intro:
    'Software engineer in the Seattle area, working mostly in C++ and systems programming. ' +
    'Below are small games I made that you can play right in your browser.',

  // Used for search results and link previews.
  description: 'Andrei Kuznetsov: software engineer. Browser games, music and notes.',

  // Links shown under the intro. Add or remove lines as you like,
  // for example { label: 'LinkedIn', href: 'https://www.linkedin.com/in/your-name/' }.
  links: [{ label: 'GitHub', href: 'https://github.com/Karavayki' }],
} as const;
