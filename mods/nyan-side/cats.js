// ponytail: a copy of mods/nyan/cats.js, because a mod cannot import from another mod's folder. Keep the two the same.
// Per cat: picture size as drawn (the whole first frame of its GIF on nyan.cat, at one scale for all),
// page background and trail colours as nyan.cat's stylesheets set them (trail: null = no rainbow on the site),
// trailPic: the trail is a picture of this width, cats/<cat>-trail.png (cut from the GIF, which draws it in),
// star: its star colour(s), or "picture" = stars/<cat>.png; absent = white.
// Left out: elevator (203 px tall at this scale, taller than the sky); slomo (its still picture is identical to sad).
export const CATS = {
  "america": {"w": 41, "h": 26, "bg": "#0f4d8f", "trail": ["#ff0000", "#ffffff", "#ff0000", "#ffffff", "#ff0000", "#ffffff"]},
  "balloon": {"w": 31, "h": 67, "bg": "#0f4d8f", "trail": null},
  "bday": {"w": 44, "h": 48, "bg": "#0f4d8f", "trail": ["#ff0000", "#ff9900", "#ffff00", "#33ff00", "#0099ff", "#6633ff"]},
  "breakfast": {"w": 41, "h": 26, "bg": "#0f4d8f", "trail": ["#72231f", "#ffffff", "#ffffff", "#a83232", "#a83232", "#ffffff"]},
  "daft": {"w": 53, "h": 43, "bg": "#0f4d8f", "trail": ["#ff0000", "#ff9900", "#ffff00", "#33ff00", "#0099ff", "#6633ff"]},
  "dub": {"w": 47, "h": 29, "bg": "#000000", "trail": null, "trailPic": 29},
  "easter": {"w": 53, "h": 32, "bg": "#ff0137", "trail": ["#ff84bd", "#ffad31", "#ffd684", "#5abd7b", "#7bceff", "#9c42a5"]},
  "fiesta": {"w": 43, "h": 27, "bg": "#0f4d8f", "trail": null, "trailPic": 68},
  "gb": {"w": 42, "h": 26, "bg": "#0f4d8f", "trail": ["#193131", "#214a31", "#527b6b", "#4a523a", "#527b3a", "#adc542"]},
  "grumpy": {"w": 43, "h": 27, "bg": "#0f4d8f", "trail": ["#ff0000", "#ff9900", "#ffff00", "#33ff00", "#0099ff", "#6633ff"]},
  "j5": {"w": 43, "h": 30, "bg": "#0f4d8f", "trail": ["#ff0000", "#ff9900", "#ffff00", "#33ff00", "#0099ff", "#6633ff"]},
  "jamaicnyan": {"w": 50, "h": 29, "bg": "#0f4d8f", "trail": ["#ff0000", "#339900", "#ffff00", "#ff0000", "#339900", "#ffff00"]},
  "jazz": {"w": 42, "h": 26, "bg": "#434343", "trail": ["#d62942", "#d66b29", "#d6b529", "#73d629", "#29adce", "#5a52de"]},
  "melon": {"w": 50, "h": 38, "bg": "#0f4d8f", "trail": ["#efc5ff", "#de94ff", "#ce5aff", "#bd19ff", "#f719ff", "#94007b"]},
  "mexinyan": {"w": 56, "h": 36, "bg": "#0f4d8f", "trail": ["#009933", "#009933", "#ffffff", "#ffffff", "#b60000", "#b60000"]},
  "mummy": {"w": 45, "h": 28, "bg": "#691f01", "trail": ["#ff0000", "#ff9900", "#ffff00", "#33ff00", "#0099ff", "#6633ff"]},
  "newyear": {"w": 45, "h": 34, "bg": "#0f4d8f", "trail": ["#ff0000", "#ff9900", "#ffff00", "#33ff00", "#0099ff", "#6633ff"], "star": ["#ff00ff", "#ff0000", "#ffff00", "#00ff00"]},
  "nyancoin": {"w": 47, "h": 32, "bg": "#0f4d8f", "trail": ["#ff0000", "#ff9900", "#ffff00", "#33ff00", "#0099ff", "#6633ff"]},
  "nyandoge": {"w": 34, "h": 27, "bg": "#0f4d8f", "trail": ["#fefdc2", "#ffff00", "#f9e830", "#f7cb10", "#faa50c", "#d27500"]},
  "nyaninja": {"w": 70, "h": 31, "bg": "#0f4d8f", "trail": ["#ff0000", "#ff9900", "#ffff00", "#33ff00", "#0099ff", "#6633ff"], "star": "picture"},
  "original": {"w": 45, "h": 28, "bg": "#0f4d8f", "trail": ["#ff0000", "#ff9900", "#ffff00", "#33ff00", "#0099ff", "#6633ff"]},
  "paddy": {"w": 42, "h": 42, "bg": "#106b42", "trail": ["#19ad63", "#19ad63", "#ffffff", "#ffffff", "#ff9933", "#ff9933"], "star": "#ffff00"},
  "pikanyan": {"w": 49, "h": 32, "bg": "#0f4d8f", "trail": ["#f7e652", "#d6d6d6", "#f7e652", "#d6d6d6", "#f7e652", "#d6d6d6"]},
  "pirate": {"w": 45, "h": 28, "bg": "#0f4d8f", "trail": null, "trailPic": 29},
  "pumpkin": {"w": 45, "h": 28, "bg": "#691f01", "trail": ["#ff0000", "#ff9900", "#ffff00", "#33ff00", "#0099ff", "#6633ff"]},
  "retro": {"w": 48, "h": 30, "bg": "#6c502d", "trail": ["#a48865", "#967a57", "#a48865", "#967a57", "#a48865", "#967a57"]},
  "sad": {"w": 41, "h": 26, "bg": "#00161e", "trail": null},
  "star": {"w": 48, "h": 30, "bg": "#0f4d8f", "trail": null, "trailPic": 68},
  "tacnayn": {"w": 42, "h": 26, "bg": "#77000d", "trail": ["#7b7b79", "#98989a", "#babdbc", "#fefefe", "#7c7c7c", "#9f9696"], "star": "picture"},
  "technyancolor": {"w": 41, "h": 26, "bg": "#0c0c0c", "trail": ["#ff0000", "#ff9900", "#ffff00", "#33ff00", "#0099ff", "#6633ff"]},
  "vday": {"w": 45, "h": 28, "bg": "#c61d26", "trail": ["#c50000", "#ff0000", "#ff5252", "#ff9999", "#ffbdbd", "#ffffff"], "star": "picture"},
  "wtf": {"w": 41, "h": 26, "bg": "#0f4d8f", "trail": ["#ff0000", "#ff9900", "#ffff00", "#33ff00", "#0099ff", "#6633ff"]},
  "xmas": {"w": 45, "h": 35, "bg": "#72d5ff", "trail": ["#33cc00", "#ffffff", "#ff0000", "#ffffff", "#33cc00", "#ffffff"], "star": "#0084ff"},
  "zombie": {"w": 45, "h": 28, "bg": "#691f01", "trail": ["#ff0000", "#ff9900", "#ffff00", "#33ff00", "#0099ff", "#6633ff"]},
};

const NAMES = Object.keys(CATS);
/** The same agent always gets the same cat, in the sky and in the sidebar. */
export const catOf = (address) => NAMES[[...address].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % NAMES.length];
/** The cat an agent shows: the one rolled or picked for it (shared "nyan.cats"), else the one its address picks. */
export const pickCat = (address, picks) => (CATS[picks?.[address]?.cat] ? picks[address].cat : catOf(address));
/** Black or white, whichever reads on that background. */
export const inkOn = (bg) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(bg.slice(i, i + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 > 150 ? "#101010" : "#ffffff";
};
