const paths={
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
 book:'<path d="M3 4.5c3.6-.8 6.5.2 9 2.2 2.5-2 5.4-3 9-2.2v14.3c-3.8-.5-6.5.2-9 2.2-2.5-2-5.2-2.7-9-2.2z"/><path d="M12 7v14"/>',
 stack:'<rect x="6" y="3" width="15" height="13" rx="2"/><path d="M3 8v11a2 2 0 0 0 2 2h13"/>',
 compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5z"/>',
 cap:'<path d="m2 9 10-5 10 5-10 5zM6 11v5q6 6 12 0v-5m4-2v7"/>',
 user:'<circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
 star:'<path d="m12 2 2.6 6.2 6.8.5-5.2 4.5 1.6 6.7-5.8-3.6-5.8 3.6 1.6-6.7-5.2-4.5 6.8-.5z"/>',
 play:'<path d="m7 4 13 8-13 8z"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 ticket:'<path d="M4 5h16v4a3 3 0 0 0 0 6v4H4v-4a3 3 0 0 0 0-6z"/>',check:'<path d="m4 12 5 5L20 6"/>',
 x:'<path d="m6 6 12 12m0-12L6 18"/>',light:'<path d="M8 15a7 7 0 1 1 8 0l-1 3H9zM9 21h6"/>',
 volume:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>', flag:'<path d="M5 22V3q4-3 8 0t7 0v10q-4 3-8 0t-7 0"/>',menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
 expand:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',edit:'<path d="m4 16 12-12 4 4-12 12H4zM13 7l4 4"/>',plus:'<path d="M12 4v16M4 12h16"/>',people:'<circle cx="9" cy="8" r="3"/><path d="M2 21v-2a7 7 0 0 1 14 0v2M16 5a3 3 0 0 1 0 6m2 3q4 1 4 6"/>',list:'<path d="m2 6 2 2 3-4M10 6h11m-19 7 2 2 3-4m3 2h11M4 20h17"/>',sound:'<path d="M3 10v4m4-8v12m5-16v20m5-16v12m4-8v4"/>',refresh:'<path d="M20 7a9 9 0 1 0 1 8M20 3v5h-5"/>',layers:'<path d="m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5"/>',back:'<path d="m14 5-7 7 7 7"/>',next:'<path d="m9 5 7 7-7 7"/>'
};
export function icon(name,size=19){return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(paths[name]||'')+'</svg>'}

