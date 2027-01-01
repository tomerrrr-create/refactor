
import { getText, translations } from '../i18n.js';

// --- Data ---
export const PALETTES = [
  {
    originalName: "Journey",
    emoji: '🌓',
    colors: ["#000000","#424242","#7B1FA2","#5E35B1","#673AB7","#9C27B0","#C2185B","#E91E63","#FF1744","#C62828","#D32F2F","#3F51B5","#1976D2","#2196F3","#42A5F5","#0097A7","#00BCD4","#4CAF50","#66BB6A","#FF5722","#FFA726","#FFC107","#BDBDBD"]
  },

  {
    originalName: "Hearts",
    emoji: "❤️",
        colors: [
        "#0B0C10", // חושך עמוק / מינימליזם
        "#141218", 
        "#1F1A24", 
        "#2B1F2D", 
        "#3D2235", // תחילת ההתעוררות של הלב
        "#522339", 
        "#6B233A", 
        "#852238", 
        "#A12033", // אדום עמוק
        "#B5363B", 
        "#C74E43", 
        "#D6684C", // התחממות והחלמה
        "#E38457", 
        "#EDA165", 
        "#F4BF76", 
        "#F9DA8A", // תחילת ההארה
        "#FCE9A1", 
        "#FDF1B6", 
        "#FEF6CC", // זהב עדין
        "#FFFBE1", 
        "#FFFCED", 
        "#FEFEFA", 
        "#FFFFFF"  // אור מאיר וטהור
    ],
    isArchived: false
},

  {
    originalName: "Zionism",
    isArchived: true,
    emoji: '🇮🇱',
    colors: ["#001F3F","#003087","#005EB8","#0077E6","#40A9FF","#A3D8FF","#E6F0FF","#F5F8FF","#FFFFFF","#FFD700","#FFCC00","#FFB300","#E67E22","#2E8B57","#3CB371","#66C76F","#98E0A0","#C8102E","#E31C3D","#8B0000","#2C2C2C","#5A5A5A","#B0B0B0"]
  },
  {
    isArchived: true,
    originalName: "The First Seven Stars",
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><circle cx="12" cy="12" r="1.5" fill="#FFFFFF"/><circle cx="6" cy="6" r="1" fill="#FFD700"/><circle cx="18" cy="5" r="1.2" fill="#00BFFF"/><circle cx="4" cy="16" r="1" fill="#FF4500"/><circle cx="20" cy="17" r="1.5" fill="#DDA0DD"/><circle cx="8" cy="20" r="1" fill="#FF8C00"/><circle cx="15" cy="19" r="1.2" fill="#B0E0E6"/><path d="M 4 16 Q 12 12 20 17" fill="none" stroke="#FFFFFF" stroke-width="0.3" opacity="0.4"/><path d="M 6 6 Q 12 12 18 5" fill="none" stroke="#FFFFFF" stroke-width="0.3" opacity="0.4"/></svg>',
    colors: ["#010005","#05010F","#0A021A","#100426","#170836","#200D49","#2E1560","#401F7A","#FF4500","#FF8C00","#FFD700","#FFFACD","#FFFFFF","#F8F8FF","#B0E0E6","#00BFFF","#1E90FF","#DDA0DD","#BA55D3","#8A2BE2","#4B0082","#2F0B45","#1A0529","#0B0114"]
  },
  {
    originalName: "Mythos",
    emoji: '🏺',
    colors: ["#0D0906","#1A1512","#2B221E","#3E3029","#564135","#705442","#8A6952","#A68064","#C39A77","#DFB68F","#FBE3B8","#D4AF37","#AA8222","#8B0000","#660000","#4A0404","#2E0E02","#1E2A3A","#2B3C53","#3C516D","#4F6889","#504136","#362A21","#1E1610"]
  },
  { 
    originalName: "New-York Autumn", 
    emoji: '🍂', 
    colors: ["#190F0B","#4E342E","#8B0000","#37474F","#5D4037","#2F4F4F","#8B3A3A","#8B4513","#A52A2A","#B22222","#795548","#556B2F","#607D8B","#808000","#6B8E23","#D2691E","#B8860B","#CD853F","#FF7F50","#C2A14A","#FF8C00","#DAA520","#F4A460"] 
  },
  { 
    originalName: "Icelandic Winter", 
    emoji: '❄️', 
    colors: ["#263238","#37474F","#455A64","#546E7A","#78909C","#9E9E9E","#03A9F4","#90A4AE","#29B6F6","#4FC3F7","#B0BEC5","#BDBDBD","#4DD0E1","#81D4FA","#80DEEA","#CFD8DC","#B3E5FC","#A7FFEB","#ECEFF1","#E1F5FE","#E6F7FF","#F5F5F5","#FFFFFF"] 
  },
  { 
    originalName: "Amazon Rainforest", 
    emoji: '🌳', 
    colors: ["#013220","#0B5345","#145A32","#0E6655","#196F3D","#117864","#117A65","#1D8348","#1E8449","#138D75","#229954","#239B56","#16A085","#27AE60","#28B463","#45B39D","#52BE80","#2ECC71","#48C9B0","#73C6B6","#58D68D","#82E0AA","#A9DFBF"] 
  },
  {
    "originalName": "Argentine Spring",
    "emoji": "🇦🇷",
    "colors": ["#6A0DAD","#B284BE","#E6E6FA","#87CEEB","#75AADB","#FFFFFF","#FFC72C","#E60000","#E03C8A","#FFAA00","#FF6700","#C71585","#7CFC00","#5A6E44","#34A853","#004000","#9B0000","#000000","#C68E65","#3B2B20","#0078AE","#FCD116","#B26B3B"]
  },
  {
    originalName: "Magma Flow",
    emoji: '🌋',
    colors: ["#000000","#1a0505","#2b0505","#3d0505","#5c0808","#7a0a0a","#9e0e0e","#bd1111","#de1414","#ff0000","#ff3300","#ff4500","#ff5e00","#ff7300","#ff8c00","#ffa500","#ffb700","#ffcc00","#ffd700","#ffe100","#ffff00","#ffffbf","#ffffff"]
  },
  { 
    originalName: "Cosmos", 
    emoji: '🌌', 
    colors: ["#000000","#0B0C10","#00008B","#1F2833","#191970","#263238","#4B0082","#37474F","#483D8B","#8A2BE2","#BA55D3","#9370DB","#1E90FF","#FF00FF","#DA70D6","#FF69B4","#00BFFF","#40E0D0","#B0E0E6","#FFFACD","#F8F8FF","#E0FFFF","#FFFFFF"] 
  },
  { 
    originalName: "Sky", 
    emoji: '☁️', 
    colors: ["#303F9F","#0D47A1","#304FFE","#3F51B5","#01579B","#1565C0","#3D5AFE","#2962FF","#1976D2","#0277BD","#2979FF","#1E88E5","#0288D1","#0091EA","#039BE5","#03A9F4","#00B0FF","#29B6F6","#4FC3F7","#40C4FF","#81D4FA","#B3E5FC","#E1F5FE"]
  },
  {
    originalName: "Golden Midnight", 
    emoji: '🔱', 
    colors: ["#000000","#0A0802","#141105","#1F1A08","#2B240B","#382F0F","#463A13","#554618","#65531D","#766123","#887029","#9B8030","#AF9038","#C4A241","#D9B44B","#EFC756","#FFD763","#FFDE7D","#FFE598","#FFECB3","#FFF2CE","#FFF9E9","#FFFFFF"]
  },
  {
    originalName: "Magic Aurora",
    emoji: '🦄',
    colors: ["#10002B","#240046","#3C096C","#5A189A","#7B2CBF","#9D4EDD","#C77DFF","#E0AAFF","#F8D7DA","#FFC8DD","#FF9EBB","#FF6392","#FF0A54","#F72585","#B5179E","#7209B7","#4CC9F0","#4895EF","#4361EE","#3F37C9","#3A0CA3","#480CA8","#32004F"]
  },
  { 
    originalName: "Deep Sea", 
    emoji: '🌊', 
    colors: ["#000000","#0B0C10","#1C1C1C","#000080","#252525","#00008B","#191970","#0000CD","#36454F","#483D8B","#2F4F4F","#0000FF","#8A2BE2","#9932CC","#6A5ACD","#008080","#008B8B","#BA55D3","#9370DB","#5F9EA0","#20B2AA","#66CDAA","#40E0D0","#00FFFF","#7FFFD4"] 
  },
  {
    originalName: "The Classic",
    emoji: "🎨",
    isArchived: true,
    colors: ["#1B1B1B","#FFFFFF","#F2E9DC","#D4C4A8","#8D6E63","#A52A2A","#C0392B","#E74C3C","#F39C12","#F1C40F","#F7E06F","#27AE60","#2ECC71","#16A085","#1ABC9C","#2471A3","#3498DB","#5DADE2","#7F8C8D","#95A5A6","#8E44AD","#9B59B6","#D35400"]
  },
  {
    originalName: "Northern Lights",
    isArchived: true,
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><circle cx="12" cy="12" r="11" fill="#030712"/><circle cx="7" cy="6" r="0.75" fill="#E5F3FF"/><circle cx="16" cy="8" r="0.5" fill="#C7D2FE"/><circle cx="12" cy="4" r="0.5" fill="#E5F3FF"/><path fill="none" stroke="#7C3AED" stroke-width="2" stroke-linecap="round" d="M3 14 Q 9 8, 14 13 T 21 9"/><path fill="none" stroke="#22C55E" stroke-width="2.5" stroke-linecap="round" d="M3 17 Q 10 10, 15 15 T 21 12"/><path fill="none" stroke="#ECFE71" stroke-width="1.5" stroke-linecap="round" d="M4 19 Q 11 12, 16 17 T 20 15"/></svg>',
    colors: ["#020617","#030712","#040815","#05091A","#05101F","#061826","#052E3B","#044155","#036672","#059669","#22C55E","#A3E635","#ECFE71","#E5F3FF","#C7D2FE","#A5B4FC","#818CF8","#7C3AED","#6D28D9","#5B21B6","#4C1D95","#312E81","#020617"]
  },
  {
    originalName: "Coffee House",
    isArchived: true,
    emoji: '☕',
    colors: ["#2b1b17","#3b2f2f","#4e3629","#5d4037","#6f4e37","#795548","#8d6e63","#a1887f","#bcaaa4","#d7ccc8","#efebe9","#ffffff","#d2b48c","#f5f5dc","#fff8e7","#deb887","#cd853f","#8b4513","#a0522d","#fffdd0","#f4a460"]
  },
  {
    originalName: "Focus",
    isArchived: true,
    emoji: '🧘',
    colors: ["#000000","#1A0B2E","#0B172E","#333333","#7F7F7F","#CCCCCC","#4A0072","#8E24AA","#C2185B","#E91E63","#EC407A","#F8BBD0","#B71C1C","#D32F2F","#F4511E","#FB8C00","#FFA726","#FFECB3","#FBC02D","#FDD835","#FFEE58","#FFF176","#FFF9C4","#FFFFFF","#1B5E20","#388E3C","#4CAF50","#81C784","#A5D6A7","#E8F5E9","#0D47A1","#1976D2","#2196F3","#42A5F5","#90CAF9","#E3F2FD","#004D40","#00796B","#009688","#4DB6AC","#80CBC4","#B2DFDB","#1A237E","#303F9F","#3F51B5","#5C6BC0","#9FA8DA","#C5CAE9"]
  },
  {
    originalName: "Monochrome",
    isArchived: true,
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><rect x="4" y="4" width="7" height="7" fill="#333333" rx="1"/><rect x="13" y="4" width="7" height="7" fill="#888888" rx="1"/><rect x="4" y="13" width="7" height="7" fill="#CCCCCC" rx="1"/><rect x="13" y="13" width="7" height="7" fill="#FFFFFF" stroke="#999999" stroke-width="0.5" rx="1"/></svg>',
    colors: ["#FFFFFF","#F9F9F9","#F3F3F3","#EDEDED","#E7E7E7","#E1E1E1","#DBDBDB","#D5D5D5","#CFCFCF","#C9C9C9","#C3C3C3","#BDBDBD","#B7B7B7","#B1B1B1","#ABABAB","#A5A5A5","#9F9F9F","#999999","#939393","#8D8D8D","#878787","#818181","#7B7B7B","#757575","#6F6F6F","#696969","#636363","#5D5D5D","#575757","#515151","#4B4B4B","#454545","#3F3F3F","#393939","#333333","#2D2D2D","#272727","#212121","#1B1B1B","#151515","#0F0F0F","#0C0C0C","#090909","#060606","#040404","#020202","#000000"]
  },
  {
    originalName: "Serene Sky",
    emoji: '🕊️',
    isArchived: true,
    colors: ["#FDFEFF","#F8FAFB","#F2F6F7","#ECF2F5","#E6EEF3","#E0EAF1","#DAE6EF","#D4E2ED","#CEDDEA","#C8D9E8","#C2D5E6","#BCD1E4","#B6CCE2","#B0C8E0","#AAC4DE","#A4C0DC","#9EBBD9","#98B7D7","#92B3D5","#8CAFD3","#86AAD1","#80A6CF","#7AA2CD","#749ECB","#6E99C8","#6895C6","#6291C4","#5C8DC2","#5688C0","#5084BE","#4A80BC","#447CBA","#3E77B7","#3873B5","#3270B0","#2D6CAB","#2868A6","#2363A1","#1E5F9C","#195B97","#145792","#0F528D","#0A4E88","#054983","#00457E","#003F73"]
  },
  {
    originalName: "Elemental Gems",
    emoji: '💎',
    isArchived: true,
    colors: ["#0F0F0F","#1C1C1C","#2A2A2A","#383838","#464646","#545454","#626262","#707070","#7E7E7E","#8C8C8C","#9A9A9A","#A8A8A8","#B6B6B6","#C4C4C4","#D2D2D2","#E0E0E0","#EEEDED","#F9F9F9","#FFFDFB","#B08D57","#C29D69","#D4AF7A","#E6C18B","#F8D39C","#4F7942","#3A6351","#2F5233","#5E8C61","#7BAE7F","#99D6A6","#135E82","#1C7A9B","#2799B9","#3AB3D0","#56CFE1","#72EFDD","#5A3E85","#6C4F96","#7E60A7","#9273B8","#A687C9","#BA9BDA","#D0B0EB","#E6C6FC","#F0DBFF","#FBF2FF"]
  },
  {
    originalName: "Electric Dreams", 
    emoji: '⚡', 
    colors: ["#000000","#000306","#00060C","#000911","#000C17","#000F1D","#001429","#001D3A","#00264C","#002F5D","#00376F","#004080","#004C97","#0057AE","#0063C5","#006FDC","#007AF3","#008CFF","#00A3FF","#00BAFF","#00D1FF","#00E8FF","#00FFFF"]
  },
  {
    originalName: "Sin City",
    isArchived: true,
    emoji: '💋',
    colors: ["#000000","#1a1a1a","#333333","#4d4d4d","#666666","#808080","#999999","#b3b3b3","#cccccc","#e6e6e6","#ffffff","#ff0000","#d30000","#a80000","#7a0000","#2b2b2b","#f0f0f0","#ff3333","#0a0a0a","#550000","#111111"]
  },
  { 
    originalName: "Desert Sunrise", 
    emoji: '🐪', 
    colors: ["#4B0610","#5A0C16","#69121C","#781822","#861E28","#95242E","#A42A34","#B33A3A","#C23640","#C94752","#D15864","#D86976","#E07A88","#E78B9A","#EE9CAC","#DDA0DD","#BDB0D0","#C3B1E1","#F1A8AB","#F3B4A9","#D8BFD8","#F6BFA8","#F8CBA6","#FAD6A5","#E6E6FA"] 
  },
  { 
    originalName: "Cherry Blossom", 
    emoji: '桜', 
    iconHTML: '<span style="color: #FFB6C1;">桜</span>', 
    colors: ["#69476E","#86688B","#8F6AAD","#A284C2","#A389A4","#BC8F8F","#B59ECB","#D4A3A3","#C0A9BD","#BDB0D0","#C3B1E1","#C9B7D4","#E1B5B5","#D8BFD8","#E0BBE4","#D6CADD","#FBC4AB","#EECBCB","#FFC4D0","#DCD0E2","#FFD1DC","#E6Dce5","#F4DEDE","#FFDDE1","#F8E9E9"] 
  },
  {
    originalName: "Mono",
    iconHTML: '<svg viewBox="0 0 24 24" aria-hidden="true" style="width: var(--icon-size); height: var(--icon-size);"><path d="M3.1 7.4C3.3 4.8 6.1 2.7 9.1 2.8c3 .1 5.8 2 6 4.6.2 2.8-2.5 5.2-5.7 5.5-3.3.3-6.5-2.2-6.3-5.5Z" fill="#eeede8" stroke="#b4b3ae" stroke-width=".65"/><path d="M5.1 6.3c1.1-1.5 3-2.1 4.7-1.7" fill="none" stroke="#fff" stroke-width=".8" stroke-linecap="round"/><path d="M8.9 16.4c-.1-2.8 2.5-5.5 5.6-5.8 3.2-.4 6.6 2 6.6 5s-2.7 5.4-6.1 5.6c-3.3.1-6-1.9-6.1-4.8Z" fill="#151719" stroke="#989da1" stroke-width=".75"/><path d="M11.3 14.3c1.1-1.3 2.9-1.8 4.4-1.5" fill="none" stroke="#61676d" stroke-width=".7" stroke-linecap="round"/></svg>',
        colors: ["#FFFFFF","#FCFCFC","#F9F9F9","#F3F3F3","#F0F0F0","#EDEDED","#E7E7E7","#E4E4E4","#E1E1E1","#DBDBDB","#D8D8D8","#D5D5D5","#CFCFCF","#CCCCCC","#C9C9C9","#C3C3C3","#C0C0C0","#BDBDBD","#B7B7B7","#B4B4B4","#B1B1B1","#ABABAB","#A8A8A8","#A5A5A5","#9F9F9F","#9C9C9C","#999999","#939393","#909090","#8D8D8D","#878787","#848484","#818181","#7B7B7B","#787878","#757575","#6F6F6F","#6C6C6C","#696969","#636363","#606060","#5D5D5D","#575757","#545454","#515151","#4B4B4B","#484848","#454545","#3F3F3F","#3C3C3C","#393939","#333333","#2D2D2D","#272727","#212121","#1B1B1B","#151515","#0F0F0F","#0C0C0C","#090909","#060606","#040404","#020202","#000000"]
  },
  {
    originalName: "Serenety",
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><text x="50%" y="50%" dominant-baseline="central" text-anchor="middle" font-size="18">🕊️</text></svg>',
        colors: ["#FDFEFF","#F8FAFB","#F2F6F7","#EFF4F6","#ECF2F5","#E6EEF3","#E3ECF2","#E0EAF1","#DAE6EF","#D7E4EE","#D4E2ED","#CEDDEA","#CBDBE9","#C8D9E8","#C2D5E6","#BFD3E5","#BCD1E4","#B6CCE2","#B3CAE1","#B0C8E0","#AAC4DE","#A7C2DD","#A4C0DC","#9EBBD9","#9BB9D8","#98B7D7","#92B3D5","#8FB1D4","#8CAFD3","#86AAD1","#83A8D0","#80A6CF","#7AA2CD","#77A0CC","#749ECB","#6E99C8","#6B97C7","#6895C6","#6291C4","#5F8FC3","#5C8DC2","#5688C0","#5386BF","#5084BE","#4A80BC","#477EBB","#447CBA","#3E77B7","#3B75B6","#3873B5","#3270B0","#2F6EAD","#2D6CAB","#2868A6","#2565A3","#2363A1","#1E5F9C","#195B97","#145792","#0F528D","#0A4E88","#054983","#00457E","#003F73"]
  },
  {
    originalName: "Golden Midnight Extended", 
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><path fill="none" stroke="#FFD700" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M10.5 15 C 9.5 15, 9 14, 9 13 C 9 11, 11 10.5, 12.5 10.5 C 15 10.5, 16.5 12.5, 16.5 15 C 16.5 18, 14 19.5, 11.5 19.5 C 8.5 19.5, 6 17.5, 6 14 C 6 10, 8.5 7, 11.5 7 L 11.5 3 C 11.5 1.5, 13.5 1.5, 13.5 3 C 13.5 5.5, 11.5 7.5, 11.5 10 L 11.5 21 C 11.5 22.5, 9.5 23, 8.5 22 C 7.5 21, 8 20, 8 20" /><circle cx="8" cy="20" r="1" fill="#FFD700" /></svg>',
        colors: ["#000000","#030201","#050401","#080602","#0a0802","#0d0a02","#0f0c03","#120e03","#141105","#171305","#1a1506","#1c1807","#1f1a08","#221c09","#251f09","#28210a","#2b240b","#2e260c","#31290d","#352c0e","#382f0f","#3c3210","#3f3511","#433812","#463a13","#4b3e14","#4f4115","#524416","#554618","#5a4a19","#5f4e1b","#62511c","#65531d","#6a571f","#6f5b21","#725e22","#766123","#7c6625","#826b27","#856d28","#887029","#8e752b","#947a2c","#987d2e","#9b8030","#a58834","#af9038","#b9993c","#c4a241","#ceab46","#d9b44b","#e4bd50","#efc756","#f7cf5c","#ffd763","#ffdb70","#ffde7d","#ffe189","#ffe598","#ffe8a6","#ffecb3","#fff2ce","#fff9e9","#ffffff"]
  },
  { 
    originalName: "Electric Dreams Extended", 
    isArchived: true,
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><path d="M13 2 L3 14 H12 L11 22 L21 10 H12 Z" fill="none" stroke="#00A3FF" stroke-width="1.5" stroke-linejoin="round"/><path d="M13 2 L3 14 H12 L11 22 L21 10 H12 Z" fill="#00376F" opacity="0.4"/></svg>',
        colors: ["#000000","#000306","#00060C","#000911","#000C17","#000F1D","#001223","#001429","#00172F","#001A34","#001D3A","#002040","#002346","#00264C","#002952","#002C57","#002F5D","#003263","#003469","#00376F","#003A75","#003D7A","#004080","#004386","#00468C","#004991","#004C97","#004F9D","#0052A2","#0054A8","#0057AE","#005AB4","#005DBA","#0060BF","#0063C5","#0066CB","#0069D0","#006CD6","#006FDC","#0072E2","#0074E8","#0077ED","#007AF3","#0080F7","#0086FB","#008CFF","#0092FF","#0098FF","#009DFF","#00A3FF","#00A9FF","#00AEFF","#00B4FF","#00BAFF","#00C0FF","#00C6FF","#00CBFF","#00D1FF","#00D9FF","#00E0FF","#00E8FF","#00F0FF","#00F7FF","#00FFFF"] 
  },
  { 
    originalName: "Jasmine Dream 64", 
    isArchived: true,
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><defs><linearGradient id="jasmineGradient" gradientTransform="rotate(90)"><stop offset="5%" stop-color="#AB6BB7" /><stop offset="95%" stop-color="#4B0082" /></linearGradient></defs><g transform="translate(12,12) rotate(18)"><path d="M0,-11 C 5,-6 5,5 0,1 C -5,5 -5,-6 0,-11 Z" transform="rotate(0)" fill="url(#jasmineGradient)"/><path d="M0,-11 C 5,-6 5,5 0,1 C -5,5 -5,-6 0,-11 Z" transform="rotate(72)" fill="url(#jasmineGradient)"/><path d="M0,-11 C 5,-6 5,5 0,1 C -5,5 -5,-6 0,-11 Z" transform="rotate(144)" fill="url(#jasmineGradient)"/><path d="M0,-11 C 5,-6 5,5 0,1 C -5,5 -5,-6 0,-11 Z" transform="rotate(216)" fill="url(#jasmineGradient)"/><path d="M0,-11 C 5,-6 5,5 0,1 C -5,5 -5,-6 0,-11 Z" transform="rotate(288)" fill="url(#jasmineGradient)"/></g><circle cx="12" cy="12" r="2.5" fill="#FFD700"/></svg>',
            colors: ["#4B0082","#530C8E","#5A189A","#61218A","#682A7A","#692489","#6A1E97","#731E91","#7B1E8A","#743993","#7A3D92","#804090","#834481","#854772","#89487D","#8C4888","#8E508A","#8F588C","#986089","#9A5D96","#9B5AA3","#9E5F87","#A0636A","#9F6975","#9E6F80","#A56D9C","#AB6BB7","#A97585","#A97691","#A8769C","#AB7A8F","#AE7E82","#B47F72","#B97F62","#B9828A","#B885B1","#B39178","#B49187","#B59095","#BD918A","#C4927E","#C5967D","#C69A7B","#CC9B6B","#D29B5A","#C59EAA","#C4A49C","#C2AA8E","#C6AC7F","#C9AD70","#D4AE74","#DEAE77","#D8B38D","#D2B7A3","#E1B674","#D9BC7E","#D0C187","#DAC078","#E3BF68","#E2C782","#E0CF9C","#E3D38E","#E5D680","#F0E595"] 
  },
  {
    originalName: "Ancient",
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><path fill="#FFD700" d="M12 3 L22 20 L2 20 Z" /><path fill="#B8860B" d="M12 3 L22 20 L12 20 Z" /></svg>',
              colors: ["#FFD700","#FFC107","#FFEE58","#FDD835","#FBC02D","#FFE082","#FFCA28","#FFF176","#FF8C00","#FF9800","#FB8C00","#FFA726","#FF7043","#FF5722","#F4511E","#F57C00","#FF1744","#F44336","#E53935","#D32F2F","#C62828","#B71C1C","#FF5252","#EF5350","#E91E63","#F06292","#FF4081","#AD1457","#D81B60","#C2185B","#EC407A","#F48FB1","#9C27B0","#7B1FA2","#8E24AA","#AB47BC","#673AB7","#5E35B1","#3F51B5","#3949AB","#2196F3","#1976D2","#1E88E5","#42A5F5","#00BCD4","#26C6DA","#0097A7","#80DEEA","#4CAF50","#43A047","#2E7D32","#66BB6A","#8BC34A","#9CCC65","#CDDC39","#AFB42B","#FFFFFF","#F5F5F5","#E0E0E0","#BDBDBD","#9E9E9E","#757575","#424242","#000000"]
  },
  {
    originalName: "Ancient 264",
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><g transform="translate(0 4) scale(.82)"><path fill="#FFD700" d="M12 3 L22 20 L2 20 Z" /><path fill="#B8860B" d="M12 3 L22 20 L12 20 Z" /></g><g fill="none" stroke="#F5E3AF" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round"><path d="M15.4 2.1q1.7-.2 3 1.3 1.3-1.5 3-1.3"/><path d="M17.6 5.3q1.4-.1 2.6 1.2 1.2-1.3 2.6-1.2"/></g></svg>',
        colors: (function() {
        const orig = ["#FFD700","#FFC107","#FFEE58","#FDD835","#FBC02D","#FFE082","#FFCA28","#FFF176","#FF8C00","#FF9800","#FB8C00","#FFA726","#FF7043","#FF5722","#F4511E","#F57C00","#FF1744","#F44336","#E53935","#D32F2F","#C62828","#B71C1C","#FF5252","#EF5350","#E91E63","#F06292","#FF4081","#AD1457","#D81B60","#C2185B","#EC407A","#F48FB1","#9C27B0","#7B1FA2","#8E24AA","#AB47BC","#673AB7","#5E35B1","#3F51B5","#3949AB","#2196F3","#1976D2","#1E88E5","#42A5F5","#00BCD4","#26C6DA","#0097A7","#80DEEA","#4CAF50","#43A047","#2E7D32","#66BB6A","#8BC34A","#9CCC65","#CDDC39","#AFB42B","#FFFFFF","#F5F5F5","#E0E0E0","#BDBDBD","#9E9E9E","#757575","#424242","#000000"];
        function hexToRgb(h) { return [parseInt(h.slice(1,3), 16), parseInt(h.slice(3,5), 16), parseInt(h.slice(5,7), 16)]; }
        function rgbToHex(r, g, b) { return "#" + [r, g, b].map(x => Math.round(x).toString(16).padStart(2, '0').toUpperCase()).join(''); }
        const rgbs = orig.map(hexToRgb);
        const dists = [];
        let totalDist = 0;
        for (let i = 0; i < rgbs.length - 1; i++) {
            let d = Math.sqrt(Math.pow(rgbs[i+1][0] - rgbs[i][0], 2) + Math.pow(rgbs[i+1][1] - rgbs[i][1], 2) + Math.pow(rgbs[i+1][2] - rgbs[i][2], 2));
            if (d === 0) d = 0.1;
            dists.push(d);
            totalDist += d;
        }
        const out = [];
        for (let i = 0; i < 264; i++) {
            if (i === 0) { out.push(orig[0]); continue; }
            if (i === 263) { out.push(orig[orig.length - 1]); continue; }
            let targetDist = (i / 263) * totalDist;
            let accum = 0;
            let s = 0;
            while (s < dists.length - 1 && accum + dists[s] <= targetDist) {
                accum += dists[s];
                s++;
            }
            let progress = (targetDist - accum) / dists[s];
            progress = Math.max(0, Math.min(1, progress));
            let c1 = rgbs[s];
            let c2 = rgbs[s+1];
            let r = c1[0] + (c2[0] - c1[0]) * progress;
            let g = c1[1] + (c2[1] - c1[1]) * progress;
            let b = c1[2] + (c2[2] - c1[2]) * progress;
            out.push(rgbToHex(r, g, b));
        }
        return out;
    })()
  },
  {
    originalName: "Aires de Primavera",
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><line x1="4" y1="22" x2="20" y2="22" stroke="#34A853" stroke-width="1.5" stroke-linecap="round"/><circle cx="16" cy="8" r="3.5" fill="#FFC72C"/><polygon points="9.5,22 11.5,5 12,3 12,22" fill="#FFFFFF"/><polygon points="14.5,22 12.5,5 12,3 12,22" fill="#75AADB"/><circle cx="8" cy="19" r="2.5" fill="#B284BE"/><circle cx="10" cy="20" r="3" fill="#6A0DAD"/><circle cx="16" cy="20" r="2.5" fill="#8E49B6"/><circle cx="13" cy="21" r="2" fill="#CCB5DC"/></svg>',
        colors: ["#6A0DAD","#8E49B6","#B284BE","#CCB5DC","#E6E6FA","#B6D9F2","#87CEEB","#7EBCED","#75AADB","#B9D5EC","#FFFFFF","#FFE396","#FFC72C","#F26316","#E60000","#E31E45","#E03C8A","#EF7145","#FFAA00","#FF8800","#FF6700","#E33E42","#C71585","#A18942","#7CFC00","#6BB622","#5A6E44","#478B4B","#34A853","#1A7429","#004000","#4D2000","#9B0000","#4D0000","#000000","#634732","#C68E65","#805D42","#3B2B20","#1E5167","#0078AE","#7E9771","#FCD116","#D79E28","#B26B3B","#9A5D33","#824F2B","#6A4123","#52331B","#3A2513","#22170B","#1C1C1F","#2F2F3E","#42425D","#55557C","#68689B","#7B7BBA","#8E8ED9","#A1A1F8","#B4B4FF","#C7C7FF","#DADAFF","#EDEDFF","#FFFFFF"]
  },
  {
    originalName: "Focus 64",
    iconHTML: '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="width: var(--icon-size); height: var(--icon-size);" fill="none" stroke-linecap="round" stroke-linejoin="round" viewBox="1 1 22 20"><defs><linearGradient id="focus64MeditationFlow" x1="3" y1="7" x2="21" y2="19" gradientUnits="userSpaceOnUse"><stop stop-color="#83d4c8"/><stop offset=".45" stop-color="#bca3ef"/><stop offset=".75" stop-color="#eab2cb"/><stop offset="1" stop-color="#f0d79f"/></linearGradient></defs><circle cx="12" cy="3.7" r="1.45" fill="#f0d79f"/><path d="M9.3 7.6Q12 6.7 14.7 7.6M9.3 7.6C8.8 9.9 7.5 11.7 4.7 12.6M14.7 7.6c.5 2.3 1.8 4.1 4.6 5M9.7 8.8l.3 4M14.3 8.8l-.3 4M10 12.8l-4.8 2.5c-3 1.7-2.2 3.1.7 3.2 2.1.1 4.3-.6 6.1-1.8 1.8 1.2 4 1.9 6.1 1.8 2.9-.1 3.7-1.5.7-3.2L14 12.8M7.5 15.1l4.5 1.6 4.5-1.6" stroke="url(#focus64MeditationFlow)" stroke-width="1"/></svg>',
                    colors: ["#000000","#1A0B2E","#0B172E","#333333","#595959","#7F7F7F","#A5A5A5","#CCCCCC","#4A0072","#8E24AA","#A81E82","#C2185B","#E91E63","#EC407A","#F27DA5","#F8BBD0","#B71C1C","#D32F2F","#E34026","#F4511E","#FB8C00","#FFA726","#FFC96C","#FFECB3","#FBC02D","#FDD835","#FFEE58","#FFF176","#FFF9C4","#FFFFFF","#1B5E20","#29762E","#388E3C","#4CAF50","#66BB6A","#81C784","#A5D6A7","#C6E5C8","#E8F5E9","#0D47A1","#135EB9","#1976D2","#2196F3","#319DF4","#42A5F5","#90CAF9","#B9DEFB","#E3F2FD","#004D40","#006355","#00796B","#009688","#4DB6AC","#66C0B8","#80CBC4","#B2DFDB","#1A237E","#25318E","#303F9F","#3F51B5","#5C6BC0","#7D89CD","#9FA8DA","#C5CAE9"]
  },

  {
    originalName: "Zionism 64",
    isArchived: true,
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><text x="50%" y="50%" dominant-baseline="central" text-anchor="middle" font-size="18">🇮🇱</text></svg>',
        colors: (function() {
        const orig = [
            "#001F3F", "#003087", "#005EB8", "#0077E6", "#0099CC", "#40A9FF", 
            "#A3D8FF", "#F5F8FF", "#FFFFFF", "#F5DEB3", "#D2B48C", "#E67E22", 
            "#FFB300", "#FFD700", "#FFF8DC", "#98E0A0", "#3CB371", "#2E8B57", 
            "#4B5320", "#E37A8C", "#E31C3D", "#C8102E", "#8B0000", "#4A0404", 
            "#2C2C2C", "#5A5A5A", "#B0B0B0"
        ];
        function hexToRgb(h) { return [parseInt(h.slice(1,3), 16), parseInt(h.slice(3,5), 16), parseInt(h.slice(5,7), 16)]; }
        function rgbToHex(r, g, b) { return "#" + [r, g, b].map(x => Math.round(x).toString(16).padStart(2, '0').toUpperCase()).join(''); }
        const rgbs = orig.map(hexToRgb);
        const dists = [];
        let totalDist = 0;
        for (let i = 0; i < rgbs.length - 1; i++) {
            let d = Math.sqrt(Math.pow(rgbs[i+1][0] - rgbs[i][0], 2) + Math.pow(rgbs[i+1][1] - rgbs[i][1], 2) + Math.pow(rgbs[i+1][2] - rgbs[i][2], 2));
            if (d === 0) d = 0.1;
            dists.push(d);
            totalDist += d;
        }
        const out = [];
        for (let i = 0; i < 64; i++) {
            if (i === 0) { out.push(orig[0]); continue; }
            if (i === 63) { out.push(orig[orig.length - 1]); continue; }
            let targetDist = (i / 63) * totalDist;
            let accum = 0;
            let s = 0;
            while (s < dists.length - 1 && accum + dists[s] <= targetDist) {
                accum += dists[s];
                s++;
            }
            let progress = (targetDist - accum) / dists[s];
            progress = Math.max(0, Math.min(1, progress));
            let c1 = rgbs[s];
            let c2 = rgbs[s+1];
            let r = c1[0] + (c2[0] - c1[0]) * progress;
            let g = c1[1] + (c2[1] - c1[1]) * progress;
            let b = c1[2] + (c2[2] - c1[2]) * progress;
            out.push(rgbToHex(r, g, b));
        }
        return out;
    })()
  },
  {
    originalName: "Zionism 264",
    isArchived: true,
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><text x="50%" y="50%" dominant-baseline="central" text-anchor="middle" font-size="18">🇮🇱</text><circle cx="18.5" cy="3.5" r="1.2" fill="#FFD700" stroke="rgba(0,0,0,0.3)" stroke-width="0.4"/><circle cx="21.5" cy="3.5" r="1.2" fill="#FFD700" stroke="rgba(0,0,0,0.3)" stroke-width="0.4"/></svg>',
    colors: (function() {
        const orig = [
            "#001F3F", "#003087", "#005EB8", "#0077E6", "#0099CC", "#40A9FF", 
            "#A3D8FF", "#F5F8FF", "#FFFFFF", "#F5DEB3", "#D2B48C", "#E67E22", 
            "#FFB300", "#FFD700", "#FFF8DC", "#98E0A0", "#3CB371", "#2E8B57", 
            "#4B5320", "#E37A8C", "#E31C3D", "#C8102E", "#8B0000", "#4A0404", 
            "#2C2C2C", "#5A5A5A", "#B0B0B0"
        ];
        function hexToRgb(h) { return [parseInt(h.slice(1,3), 16), parseInt(h.slice(3,5), 16), parseInt(h.slice(5,7), 16)]; }
        function rgbToHex(r, g, b) { return "#" + [r, g, b].map(x => Math.round(x).toString(16).padStart(2, '0').toUpperCase()).join(''); }
        const rgbs = orig.map(hexToRgb);
        const dists = [];
        let totalDist = 0;
        for (let i = 0; i < rgbs.length - 1; i++) {
            let d = Math.sqrt(Math.pow(rgbs[i+1][0] - rgbs[i][0], 2) + Math.pow(rgbs[i+1][1] - rgbs[i][1], 2) + Math.pow(rgbs[i+1][2] - rgbs[i][2], 2));
            if (d === 0) d = 0.1;
            dists.push(d);
            totalDist += d;
        }
        const out = [];
        for (let i = 0; i < 264; i++) {
            if (i === 0) { out.push(orig[0]); continue; }
            if (i === 263) { out.push(orig[orig.length - 1]); continue; }
            let targetDist = (i / 263) * totalDist;
            let accum = 0;
            let s = 0;
            while (s < dists.length - 1 && accum + dists[s] <= targetDist) {
                accum += dists[s];
                s++;
            }
            let progress = (targetDist - accum) / dists[s];
            progress = Math.max(0, Math.min(1, progress));
            let c1 = rgbs[s];
            let c2 = rgbs[s+1];
            let r = c1[0] + (c2[0] - c1[0]) * progress;
            let g = c1[1] + (c2[1] - c1[1]) * progress;
            let b = c1[2] + (c2[2] - c1[2]) * progress;
            out.push(rgbToHex(r, g, b));
        }
        return out;
    })()
  },
  
  {
    originalName: "Focus 264",
    iconHTML: '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);" fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="#E9C77F" stroke-width=".85"><circle cx="10" cy="5.7" r="1.75"/><path d="M8.6 8.7C6.1 9.4 7.4 12.5 4.5 13.4M11.4 8.7c2.5.7 1.2 3.8 4.1 4.7M4.5 13.4q.4 2.2 5.5 2.2t5.5-2.2"/><path d="M9 21.9C5 21.4 3.6 19.3 2.1 17.3 5.8 17.2 8.3 18.5 9 21.9Z" stroke="#8CCDC7"/><path d="M11 21.9c4-.5 5.4-2.6 6.9-4.6-3.7-.1-6.2 1.2-6.9 4.6Z"/><path d="M10 22.2q-3.3-3.2 0-6.2 3.3 3 0 6.2Z" stroke="#C9A9DA"/></g><path d="M10.5 9q-2.6 2 .2 4.7" stroke="#73BFC8" stroke-width=".9"/><g fill="none" stroke="#F5E3AF" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round"><path d="M15.4 2.1q1.7-.2 3 1.3 1.3-1.5 3-1.3"/><path d="M17.6 5.3q1.4-.1 2.6 1.2 1.2-1.3 2.6-1.2"/></g></svg>',
    colors: (function() {
        const orig = ["#000000","#1A0B2E","#0B172E","#333333","#595959","#7F7F7F","#A5A5A5","#CCCCCC","#4A0072","#8E24AA","#A81E82","#C2185B","#E91E63","#EC407A","#F27DA5","#F8BBD0","#B71C1C","#D32F2F","#E34026","#F4511E","#FB8C00","#FFA726","#FFC96C","#FFECB3","#FBC02D","#FDD835","#FFEE58","#FFF176","#FFF9C4","#FFFFFF","#1B5E20","#29762E","#388E3C","#4CAF50","#66BB6A","#81C784","#A5D6A7","#C6E5C8","#E8F5E9","#0D47A1","#135EB9","#1976D2","#2196F3","#319DF4","#42A5F5","#90CAF9","#B9DEFB","#E3F2FD","#004D40","#006355","#00796B","#009688","#4DB6AC","#66C0B8","#80CBC4","#B2DFDB","#1A237E","#25318E","#303F9F","#3F51B5","#5C6BC0","#7D89CD","#9FA8DA","#C5CAE9"];
        function hexToRgb(h) { return [parseInt(h.slice(1,3), 16), parseInt(h.slice(3,5), 16), parseInt(h.slice(5,7), 16)]; }
        function rgbToHex(r, g, b) { return "#" + [r, g, b].map(x => Math.round(x).toString(16).padStart(2, '0').toUpperCase()).join(''); }
        const rgbs = orig.map(hexToRgb);
        const dists = [];
        let totalDist = 0;
        for (let i = 0; i < rgbs.length - 1; i++) {
            let d = Math.sqrt(Math.pow(rgbs[i+1][0] - rgbs[i][0], 2) + Math.pow(rgbs[i+1][1] - rgbs[i][1], 2) + Math.pow(rgbs[i+1][2] - rgbs[i][2], 2));
            if (d === 0) d = 0.1;
            dists.push(d);
            totalDist += d;
        }
        const out = [];
        for (let i = 0; i < 264; i++) {
            if (i === 0) { out.push(orig[0]); continue; }
            if (i === 263) { out.push(orig[orig.length - 1]); continue; }
            let targetDist = (i / 263) * totalDist;
            let accum = 0;
            let s = 0;
            while (s < dists.length - 1 && accum + dists[s] <= targetDist) {
                accum += dists[s];
                s++;
            }
            let progress = (targetDist - accum) / dists[s];
            progress = Math.max(0, Math.min(1, progress));
            let c1 = rgbs[s];
            let c2 = rgbs[s+1];
            let r = c1[0] + (c2[0] - c1[0]) * progress;
            let g = c1[1] + (c2[1] - c1[1]) * progress;
            let b = c1[2] + (c2[2] - c1[2]) * progress;
            out.push(rgbToHex(r, g, b));
        }
        return out;
    })()
  },
  {
    originalName: "Gems",
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><text x="50%" y="50%" dominant-baseline="central" text-anchor="middle" font-size="18">💎</text></svg>',
        colors: ["#0F0F0F","#1C1C1C","#2A2A2A","#313131","#383838","#464646","#545454","#5B5B5B","#626262","#707070","#7E7E7E","#8C8C8C","#939393","#9A9A9A","#A8A8A8","#B6B6B6","#BDBDBD","#C4C4C4","#D2D2D2","#E0E0E0","#E7E6E6","#EEEDED","#F9F9F9","#FFFDFB","#B08D57","#B99560","#C29D69","#CBA671","#D4AF7A","#E6C18B","#EFCA93","#F8D39C","#4F7942","#3A6351","#2F5233","#476F4A","#5E8C61","#6C9D70","#7BAE7F","#8AC293","#99D6A6","#135E82","#1C7A9B","#228AAA","#2799B9","#31A6C5","#3AB3D0","#48C1D9","#56CFE1","#72EFDD","#5A3E85","#6C4F96","#75589F","#7E60A7","#9273B8","#9C7DC1","#A687C9","#BA9BDA","#C5A6E3","#D0B0EB","#DBBBF4","#E6C6FC","#F0DBFF","#FBF2FF"]
  },
  { 
    originalName: "Plasma Overload", 
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><circle cx="12" cy="12" r="10" fill="none" stroke="#004C97" stroke-width="1.5"/><circle cx="12" cy="12" r="6" fill="#00D1FF" opacity="0.6"/><circle cx="12" cy="12" r="2.5" fill="#FFFFFF"/><path d="M12 2 L12 5 M12 19 L12 22 M2 12 L5 12 M19 12 L22 12 M5 5 L7 7 M17 17 L19 19 M19 5 L17 7 M5 19 L7 17" stroke="#00FFFF" stroke-width="1.5" stroke-linecap="round"/></svg>',
    colors: ["#000000","#000306","#00060C","#000911","#000C17","#000F1D","#001223","#001429","#00172F","#001A34","#001D3A","#002040","#002346","#00264C","#002952","#002C57","#002F5D","#003263","#003469","#00376F","#003A75","#003D7A","#004080","#004386","#00468C","#004991","#004C97","#004F9D","#0052A2","#0054A8","#0057AE","#005AB4","#005DBA","#0060BF","#0063C5","#0066CB","#0069D0","#006CD6","#006FDC","#0073E4","#0076EB","#007AF3","#0080F7","#0086FB","#008CFF","#0094FF","#009BFF","#00A3FF","#00ABFF","#00B2FF","#00BAFF","#00C2FF","#00C9FF","#00D1FF","#00D9FF","#00E0FF","#00E8FF","#00F0FF","#00F7FF","#00FFFF","#33FFFF","#66FFFF","#99FFFF","#CCFFFF"]
  },
  {
    originalName: "Healing Aura",
    isArchived: true,  
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><path d="M12 21 C 12 21 4 16 4 10 C 4 7 7 6 9 8 C 10 9 12 13 12 13 C 12 13 14 9 15 8 C 17 6 20 7 20 10 C 20 16 12 21 12 21 Z" fill="none" stroke="#F9C6C5" stroke-width="1.5"/><path d="M12 21 C 12 21 9 14 9 10 C 9 8 11 7 12 9 C 13 7 15 8 15 10 C 15 14 12 21 12 21 Z" fill="#80D0C7" opacity="0.6"/><path d="M12 2 L 12 4 M 12 6 L 12 7" stroke="#FFDEAD" stroke-width="1.5" stroke-linecap="round"/></svg>',
    colors: ["#1A3A3A","#405B5B","#667C7C","#8C9C9C","#B3BDBD","#D9DEDE","#FFFFFF","#FADADD","#F9C6C5","#F7A3A2","#E88282","#F4AE9E","#FFDAB9","#FFC3A0","#FFDEB6","#FFFACD","#FAFAD2","#FFDEAD","#F3D6A3","#DEB887","#D2B48C","#E1DABE","#F0FFF0","#D3F2D3","#B3E0B3","#98D8AA","#77C38B","#58A16F","#75BB99","#92D4C4","#AFEEEE","#A5E1E1","#80D0C7","#64BDB3","#48A9A6","#3E8E7E","#66AA9E","#8FC6BE","#B8E3DF","#E0FFFF","#CDEAF5","#B0E0E6","#87CEEB","#76BAD8","#64A6C4","#4682B4","#6E9BC6","#96B4D7","#BECDE8","#E6E6FA","#D8BFD8","#C3B1E1","#B19CD9","#9370DB","#7A68A6","#A397B8","#CCC6CA","#F5F5DC","#F5DEB3","#D3D3D3","#C0C0C0","#A9A9A9","#949494","#808080"]
  },
  { 
    originalName: "Jasmine Stardust Aura",
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><defs><linearGradient id="auraGrad" x1="0%" y1="100%" x2="100%" y2="0%"><stop offset="0%" stop-color="#3B0066"/><stop offset="50%" stop-color="#AB6BB7"/><stop offset="100%" stop-color="#FDF9EB"/></linearGradient></defs><circle cx="5" cy="5" r="0.6" fill="#FDF9EB"/><circle cx="19" cy="7" r="0.8" fill="#FDF9EB"/><circle cx="4" cy="18" r="0.5" fill="#FDF9EB"/><circle cx="20" cy="19" r="0.7" fill="#FDF9EB"/><circle cx="12" cy="12" r="1.5" fill="#FDF9EB"/><path d="M12 20C7.5 20 4 16.5 4 12C4 7.5 7.5 4 12 4" fill="none" stroke="url(#auraGrad)" stroke-width="2.8" stroke-linecap="round"/><path d="M12 4C16.5 4 20 7.5 20 12C20 16.5 16.5 20 12 20" fill="none" stroke="url(#auraGrad)" stroke-width="2.8" stroke-linecap="round" opacity="0.6"/><path d="M12 8 Q 12 12, 16 12 Q 12 12, 12 16 Q 12 12, 8 12 Q 12 12, 12 8" fill="url(#auraGrad)"/></svg>', 
    colors: ["#3B0066","#420075","#4B0082","#510B89","#5A189A","#60218A","#682A7A","#692488","#6A1E97","#721E90","#7B1E8A","#772B8E","#743993","#7A3C91","#804090","#824381","#854772","#88477D","#8C4888","#8D508A","#8F588C","#935C8A","#986089","#995D96","#9B5AA3","#9E5E86","#A0636A","#9E6F80","#A46D9B","#AB6BB7","#AA709E","#A97585","#A8769C","#AB7A8F","#AE7E82","#B37E72","#B97F62","#B885B1","#B39178","#B59095","#BD9189","#C4927E","#C69A7B","#CC9A6A","#D29B5A","#C59EAA","#C2AA8E","#C9AD70","#D3AD73","#DEAE77","#D2B7A3","#E1B674","#D0C187","#E3BF68","#E0CF9C","#E5D680","#EBE08A","#F0E595","#F2E9A3","#F4ECB1","#F6EFC0","#F8F3CE","#FAF6DC","#FDF9EB"]
  },
  { 
    originalName: "Jasmine Dream",
    isArchived: true,  
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><defs><linearGradient id="jasmineGradient" gradientTransform="rotate(90)"><stop offset="5%" stop-color="#AB6BB7" /><stop offset="95%" stop-color="#4B0082" /></linearGradient></defs><g transform="translate(12,12) rotate(18)"><path d="M0,-11 C 5,-6 5,5 0,1 C -5,5 -5,-6 0,-11 Z" transform="rotate(0)" fill="url(#jasmineGradient)"/><path d="M0,-11 C 5,-6 5,5 0,1 C -5,5 -5,-6 0,-11 Z" transform="rotate(72)" fill="url(#jasmineGradient)"/><path d="M0,-11 C 5,-6 5,5 0,1 C -5,5 -5,-6 0,-11 Z" transform="rotate(144)" fill="url(#jasmineGradient)"/><path d="M0,-11 C 5,-6 5,5 0,1 C -5,5 -5,-6 0,-11 Z" transform="rotate(216)" fill="url(#jasmineGradient)"/><path d="M0,-11 C 5,-6 5,5 0,1 C -5,5 -5,-6 0,-11 Z" transform="rotate(288)" fill="url(#jasmineGradient)"/></g><circle cx="12" cy="12" r="2.5" fill="#FFD700"/></svg>', 
    colors: ["#4B0082","#5A189A","#682A7A","#6A1E97","#7B1E8A","#743993","#804090","#854772","#8C4888","#8F588C","#986089","#9B5AA3","#A0636A","#9E6F80","#AB6BB7","#A97585","#A8769C","#AE7E82","#B97F62","#B885B1","#B39178","#B59095","#C4927E","#C69A7B","#D29B5A","#C59EAA","#C2AA8E","#C9AD70","#DEAE77","#D2B7A3","#E1B674","#D0C187","#E3BF68","#E0CF9C","#E5D680","#F0E595"] 
  },
  { 
    originalName: "Japanese Spring", 
    emoji: '🌸', 
    colors: ["#4A148C","#B39DDB","#F48FB1","#64B5F6","#81C784","#90CAF9","#87CEFA","#81D4FA","#A5D6A7","#D1C4E9","#FFB7C5","#F8BBD0","#80DEEA","#FFC0CB","#C1E1C1","#FFD1DC","#B3E5FC","#DCEDC8","#E6E6FA","#FFECB3","#A7FFEB","#FFF59D","#FFF9C4","#FFF8DC"] 
  },
  { 
    originalName: "Brazilian Summer", 
    emoji: '☀️', 
    colors: ["#000050","#2962FF","#F50057","#FF1493","#1E90FF","#FF5722","#00A86B","#FF69B4","#FF7F50","#00B0FF","#00C853","#00BFFF","#2ECC71","#00C4FF","#64DD17","#00E676","#40E0D0","#FFC107","#1DE9B6","#FFD700","#FDD835","#00FF7F","#18FFFF","#FFEB3B"] 
  },
  {
    originalName: "Amethyst Dream",
    isArchived: true,
    emoji: '🔮',
    colors: ["#1a0b1e","#220e29","#2b1235","#331541","#3b184d","#441b59","#4c1e65","#552171","#5d247d","#662789","#6e2a95","#772da1","#7f30ad","#813ec3","#8b4ec8","#955dcd","#9f6dd2","#a97cd7","#b38cdc","#bd9be1","#c7aae6","#d1baeb","#dbc9f0","#e5d8f5","#efe8fa","#f9f7ff","#f5eeff","#f0e2ff","#ebd6ff","#e6caff","#e2bdff","#deafff","#d9a2ff","#d494ff","#cf85ff","#ca76ff","#c568ff","#c059ff","#bb4aff","#b243f5","#aa40e9","#a13cdd","#9939d1","#9036c5","#8833b9","#772ebf"]
  },
  {
    isArchived: true, 
    originalName: "Night Rainbow",
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><defs><clipPath id="nrClip"><circle cx="12" cy="12" r="10.5"/></clipPath></defs><circle cx="12" cy="12" r="11" fill="#000000"/><g clip-path="url(#nrClip)" transform="rotate(-45 12 12)"><rect x="-5" y="3.75" width="34" height="1.5" fill="#8c28dc"/><rect x="-5" y="6.75" width="34" height="1.5" fill="#00b4ff"/><rect x="-5" y="9.75" width="34" height="1.5" fill="#109664"/><rect x="-5" y="12.75" width="34" height="1.5" fill="#ffc800"/><rect x="-5" y="15.75" width="34" height="1.5" fill="#eb5a5a"/><rect x="-5" y="18.75" width="34" height="1.5" fill="#ff3296"/></g></svg>',
        colors: (function() {
      const stops = [{pos:0,r:0,g:0,b:0},{pos:15,r:15,g:0,b:30},{pos:32,r:140,g:40,b:220},{pos:50,r:0,g:15,b:40},{pos:68,r:0,g:180,b:255},{pos:85,r:0,g:25,b:15},{pos:104,r:16,g:150,b:100},{pos:122,r:25,g:20,b:0},{pos:140,r:255,g:200,b:0},{pos:158,r:35,g:5,b:10},{pos:176,r:235,g:90,b:90},{pos:194,r:25,g:0,b:20},{pos:214,r:255,g:50,b:150},{pos:236,r:15,g:0,b:10},{pos:255,r:0,g:0,b:0}];
      const out = [];
      for (let i = 0; i < 256; i++) {
          let s = 0;
          while (s < stops.length - 2 && i >= stops[s+1].pos) { s++; }
          const start = stops[s];
          const end = stops[s+1];
          const segmentLen = end.pos - start.pos;
          const progress = segmentLen === 0 ? 0 : (i - start.pos) / segmentLen;
          const ease = progress * progress * (3 - 2 * progress); 
          const r = Math.round(start.r + (end.r - start.r) * ease);
          const g = Math.round(start.g + (end.g - start.g) * ease);
          const b = Math.round(start.b + (end.b - start.b) * ease);
          out.push('#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join(''));
      }
      // Keep the original darkest entry unique after rounding.
      out[1] = '#000001';
      out[253] = '#010000';
      out[254] = '#000100';
      out[255] = '#000101';
      return out;
    })()
  },
  {
    originalName: "Night Rainbow 264",
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><defs><clipPath id="nrClip"><circle cx="12" cy="12" r="10.5"/></clipPath></defs><circle cx="12" cy="12" r="11" fill="#000000"/><g clip-path="url(#nrClip)" transform="rotate(-45 12 12)"><rect x="-5" y="3.75" width="34" height="1.5" fill="#8c28dc"/><rect x="-5" y="6.75" width="34" height="1.5" fill="#00b4ff"/><rect x="-5" y="9.75" width="34" height="1.5" fill="#109664"/><rect x="-5" y="12.75" width="34" height="1.5" fill="#ffc800"/><rect x="-5" y="15.75" width="34" height="1.5" fill="#eb5a5a"/><rect x="-5" y="18.75" width="34" height="1.5" fill="#ff3296"/></g></svg>',
            colors: (function() {
      const stops = [{pos:0,r:0,g:0,b:0},{pos:15,r:15,g:0,b:30},{pos:33,r:140,g:40,b:220},{pos:52,r:0,g:15,b:40},{pos:70,r:0,g:180,b:255},{pos:88,r:0,g:25,b:15},{pos:107,r:16,g:150,b:100},{pos:126,r:25,g:20,b:0},{pos:144,r:255,g:200,b:0},{pos:163,r:35,g:5,b:10},{pos:182,r:235,g:90,b:90},{pos:200,r:25,g:0,b:20},{pos:221,r:255,g:50,b:150},{pos:243,r:15,g:0,b:10},{pos:263,r:0,g:0,b:0}];
      const out = [];
      for (let i = 0; i < 264; i++) {
          let s = 0;
          while (s < stops.length - 2 && i >= stops[s+1].pos) { s++; }
          const start = stops[s];
          const end = stops[s+1];
          const segmentLen = end.pos - start.pos;
          const progress = segmentLen === 0 ? 0 : (i - start.pos) / segmentLen;
          const ease = progress * progress * (3 - 2 * progress); 
          const r = Math.round(start.r + (end.r - start.r) * ease);
          const g = Math.round(start.g + (end.g - start.g) * ease);
          const b = Math.round(start.b + (end.b - start.b) * ease);
          out.push('#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join(''));
      }
      // Keep the original darkest entry unique after rounding.
      out[1] = '#000001';
      out[261] = '#010000';
      out[262] = '#000100';
      out[263] = '#000101';
      return out;
    })()
  },
  {
    originalName: "Primavera Porteña 264",
iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><path d="M12 21 C 12 18 10 17 10 13 C 10 9 13 8 15 7" fill="none" stroke="#004000" stroke-width="1.5" stroke-linecap="round"/><circle cx="15" cy="7" r="2.5" fill="#E03C8A"/><circle cx="10" cy="10" r="2.5" fill="#6A0DAD"/><circle cx="5" cy="13" r="2" fill="#87CEEB"/><circle cx="12" cy="11" r="3" fill="#FCD116"/><circle cx="18" cy="11" r="2" fill="#FFAA00"/><circle cx="12" cy="11" r="1.5" fill="#6A0DAD"/><circle cx="11.5" cy="10" r="0.5" fill="#FFFFFF"/><circle cx="12.5" cy="10" r="0.5" fill="#FFFFFF"/><path d="M11 12 C 11 13, 13 13, 13 12" fill="none" stroke="#6A0DAD" stroke-width="1.2" stroke-linecap="round"/></svg>',
    colors: ["#6A0DAD","#731CAF","#7C2BB2","#853AB4","#8E49B6","#9758B8","#A066BA","#A975BC","#B284BE","#B890C6","#BF9CCD","#C6A9D4","#CCB5DC","#D2C1E4","#D9CEEB","#E0DAF2","#E6E6FA","#D6E2F7","#C6DDF5","#B6D9F2","#A6D5F0","#97D2ED","#87CEEB","#82C5EC","#7EBCED","#7AB3E4","#75AADB","#83B3DE","#90BBE2","#9EC4E5","#ABCCE9","#B9D5EC","#C7DDF0","#D5E6F4","#E3EEF7","#F1F7FB","#FFFFFF","#FFFAEE","#FFF6DC","#FFF1CA","#FFECB9","#FFE8A8","#FFE396","#FFDF87","#FFDB78","#FFD769","#FFD359","#FFCF4A","#FFCB3B","#FFC72C","#FDB628","#FBA625","#F89521","#F6841D","#F4741A","#F26316","#F05212","#EE420F","#EC320B","#EA2107","#E81004","#E60000","#E5060E","#E50C1C","#E41229","#E41837","#E31E45","#E22453","#E22A61","#E1306E","#E1367C","#E03C8A","#E3477C","#E6516E","#E95C61","#EC6653","#EF7145","#F27A3A","#F4842E","#F78E22","#FA9717","#FCA00C","#FFAA00","#FF9900","#FF8800","#FF7800","#FF6700","#F95F0D","#F4571A","#EE4E28","#E94635","#E33E42","#DD364F","#D82E5D","#D2256A","#CD1D78","#C71585","#C2247D","#BE3274","#B9406C","#B44F64","#AF5E5B","#AA6C53","#A67A4A","#A18942","#9C973A","#98A632","#93B429","#8EC221","#8AD119","#85DF10","#81EE08","#7CFC00","#79EE07","#75E00E","#72D214","#6EC41B","#6BB622","#68A829","#649930","#618B36","#5D7C3D","#5A6E44","#507C48","#478B4B","#3E9A4F","#34A853","#2E9B48","#278E3E","#208134","#1A7429","#14671F","#0D5A14","#064D0A","#004000","#0F3A00","#1F3300","#2E2D00","#3E2600","#4D2000","#5D1A00","#6C1300","#7C0D00","#8B0600","#9B0000","#8B0000","#7C0000","#6C0000","#5D0000","#4D0000","#3E0000","#2E0000","#1F0000","#0F0000","#000000","#0C0906","#19120C","#251B13","#322419","#3E2C1F","#4A3526","#573E2C","#634732","#6F5038","#7C593F","#886245","#946A4C","#A17352","#AD7C58","#BA855F","#C68E65","#BA865F","#AF7E59","#A37654","#976D4E","#8C6548","#805D42","#74553C","#694C37","#5E4431","#523C2B","#463326","#3B2B20","#35332E","#2F3A3C","#2A424B","#244959","#1E5167","#185975","#126183","#0C6892","#0670A0","#0078AE","#107CA6","#20809F","#2F8497","#3F8890","#4F8B88","#5E8F80","#6E9379","#7E9771","#8B9D68","#97A35F","#A4A856","#B0AE4D","#BDB444","#CABA3A","#D6C031","#E3C528","#EFCB1F","#FCD116","#F3C41A","#EAB81F","#E0AB24","#D79E28","#CE912D","#C48432","#BB7836","#B26B3B","#A66437","#9A5D33","#8E562F","#824F2B","#764827","#6A4123","#5E3A1F","#52331B","#462C17","#3A2513","#2E1E0F","#22170B","#1F1A15","#1C1C1F","#222229","#292934","#2F2F3E","#353548","#3C3C53","#42425D","#484867","#4F4F72","#55557C","#5B5B86","#626291","#68689B","#6E6EA5","#7575B0","#7B7BBA","#8181C4","#8888CF","#8E8ED9","#9494E3","#9B9BEE","#A1A1F8","#AAAAFC","#B4B4FF","#BEBEFF","#C7C7FF","#D0D0FF","#DADAFF","#E4E4FF","#EDEDFF","#F6F6FF","#FFFFFF"]
  },
  {
    originalName: "Earth & Spirit",
iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><text x="50%" y="50%" dominant-baseline="central" text-anchor="middle" font-size="18">🌿</text></svg>',
    colors: ["#05020a","#06030b","#06030c","#07040e","#07040f","#080510","#080511","#090612","#090613","#0a0715","#0a0716","#0b0817","#0c0818","#0c0919","#0d091b","#0d0a1c","#0e0a1d","#0e0b1e","#0f0b1f","#0f0c21","#100c22","#100d23","#110d24","#120e27","#121029","#13112b","#13132e","#141430","#141533","#151735","#151838","#16193a","#161b3c","#171c3f","#171e41","#181f44","#182046","#192248","#19234b","#1a244d","#1a2650","#1b2752","#1b2855","#1c2a57","#1c2b59","#1d2e5a","#1d305c","#1d325d","#1e345e","#1e375f","#1f3960","#1f3b62","#203d63","#203f64","#214265","#214466","#224667","#224869","#224b6a","#234d6b","#234f6c","#24516d","#24546f","#255670","#255871","#265a72","#265c73","#265d71","#275d6f","#275d6d","#285e6b","#285e69","#285f67","#295f65","#296063","#296061","#2a615f","#2a615d","#2a625c","#2b625a","#2b6358","#2c6356","#2c6354","#2c6452","#2d6450","#2d654e","#2d654c","#2e664a","#2f6649","#316748","#336747","#356846","#376845","#386844","#3a6944","#3c6943","#3e6a42","#406a41","#426b40","#446b3f","#466c3e","#486c3d","#4a6d3d","#4c6d3c","#4e6d3b","#506e3a","#526e39","#546f38","#566f37","#587037","#5a7136","#5e7236","#617437","#657537","#687737","#6b7937","#6f7a37","#727c38","#757d38","#797f38","#7c8138","#808239","#838439","#868539","#8a8739","#8d893a","#908a3a","#948c3a","#978d3a","#9b8f3a","#9e913b","#a1923b","#a4933b","#a6943b","#a8953b","#aa963b","#ac973b","#af983b","#b1983b","#b3993b","#b59a3b","#b79b3b","#b99c3b","#bb9c3a","#bd9d3a","#bf9e3a","#c19f3a","#c4a03a","#c6a13a","#c8a13a","#caa23a","#cca33a","#cea43a","#d0a53a","#d1a43a","#d0a139","#d09f38","#d09d37","#cf9b36","#cf9835","#cf9635","#ce9434","#ce9133","#ce8f32","#cd8d31","#cd8b30","#cc8830","#cc862f","#cc842e","#cb812d","#cb7f2c","#cb7d2c","#ca7b2b","#ca782a","#c97629","#c97428","#c87228","#c66f28","#c56d28","#c36b28","#c26928","#c06628","#be6428","#bd6228","#bb6028","#ba5d28","#b85b28","#b65928","#b55728","#b35428","#b25228","#b05028","#ae4e28","#ad4c28","#ab4928","#aa4728","#a84528","#a64328","#a44128","#a03f28","#9d3d27","#9a3c27","#963a27","#933927","#903727","#8d3527","#893426","#863226","#833026","#7f2f26","#7c2d26","#792b25","#762a25","#722825","#6f2625","#6c2525","#682325","#652224","#622024","#5f1e24","#5c1d23","#591c23","#571c22","#541b22","#521a21","#4f1920","#4d1820","#4a171f","#47161e","#45151e","#42151d","#40141c","#3d131c","#3b121b","#38111b","#36101a","#330f19","#300f19","#2e0e18","#2b0d17","#290c17","#260b16","#250b15","#230a15","#220a14","#200914","#1f0913","#1d0913","#1c0812","#1a0812","#190711","#170711","#160710","#14060f","#13060f","#11050e","#10050e","#0e040d","#0d040d","#0b040c","#0a030c","#08030b","#07020b","#05020b"]
  },
  {
    originalName: "Air",
    isArchived: true,
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><defs><linearGradient id="planeTop" x1="0%" y1="100%" x2="100%" y2="0%"><stop offset="0%" stop-color="#e19477"/><stop offset="100%" stop-color="#ffefb0"/></linearGradient><linearGradient id="planeBottom" x1="0%" y1="100%" x2="100%" y2="0%"><stop offset="0%" stop-color="#3b2358"/><stop offset="100%" stop-color="#d48385"/></linearGradient></defs><path d="M22 2 L3 10 L11 13 Z" fill="url(#planeTop)"/><path d="M22 2 L11 13 L14 21 Z" fill="url(#planeBottom)"/></svg>',
    colors: ["#2a1b4d","#2c1c4e","#2e1d50","#301e51","#331f52","#352054","#372155","#392257","#3b2358","#3d2459","#3f255b","#42275c","#44285d","#46295f","#482a60","#4a2b62","#4c2c63","#4e2d64","#512e66","#532f67","#553068","#57316a","#59326b","#5c346c","#5f356d","#61376e","#64386f","#67396f","#693b70","#6c3c71","#6f3e72","#713f73","#744174","#774275","#7a4475","#7c4576","#7f4777","#824878","#844979","#874b7a","#8a4c7b","#8c4e7c","#8f4f7c","#92517d","#95527e","#98557e","#9b577f","#9e597f","#a15c7f","#a45e80","#a76080","#aa6380","#ad6581","#b06781","#b36a81","#b66c82","#b96e82","#bc7182","#bf7383","#c27583","#c57883","#c87a83","#cb7c84","#ce7f84","#d18184","#d48385","#d68585","#d88783","#d98981","#da8b80","#db8d7e","#dd8f7c","#de907b","#df9279","#e19477","#e29676","#e39874","#e49a73","#e69b71","#e79d6f","#e89f6e","#e9a16c","#eba36a","#eca469","#eda667","#efa865","#f0aa64","#f1ac62","#f2ae61","#f3b062","#f3b262","#f4b463","#f5b663","#f5b863","#f6ba64","#f6bc64","#f7be65","#f8c065","#f8c266","#f9c466","#f9c667","#fac867","#fbca68","#fbcc68","#fccf68","#fcd169","#fdd369","#fdd56a","#fed76a","#ffd96b","#ffda6d","#ffdc70","#ffdd74","#ffde78","#ffdf7c","#ffe07f","#ffe183","#ffe287","#ffe48a","#ffe58e","#ffe692","#ffe796","#ffe899","#ffe99d","#ffeaa1","#ffeca5","#ffeda8","#ffeeac","#ffefb0","#fff0b4","#fff1b7","#fff2bb","#fff3bf","#fff4c2","#fff4c5","#fff5c8","#fff5cb","#fff6ce","#fff7d1","#fff7d4","#fff8d7","#fff8da","#fff9dd","#fff9e0","#fffae3","#fffae6","#fffbe9","#fffbec","#fffcef","#fffdf2","#fffdf5","#fffef8","#fffefb","#fffffe","#feffff","#fdfeff","#fcfefe","#fbfdfe","#fafdfe","#f9fcfe","#f7fcfd","#f6fbfd","#f5fbfd","#f4fafd","#f3fafd","#f2f9fc","#f1f9fc","#f0f8fc","#eef8fc","#edf7fb","#ecf7fb","#ebf6fb","#eaf6fb","#e9f5fb","#e8f5fa","#e6f4fa","#e4f3fa","#e1f2f9","#dff1f9","#dcf0f8","#d9eff8","#d6eef7","#d4edf7","#d1ecf7","#ceebf6","#cceaf6","#c9e9f5","#c6e8f5","#c3e7f4","#c1e6f4","#bee5f3","#bbe4f3","#b8e3f2","#b6e1f2","#b3e0f1","#b0dff1","#addef1","#abddf0","#a8dcf0","#a4daef","#a1d8ef","#9ed6ee","#9ad4ee","#97d3ed","#94d1ed","#91cfec","#8dcdec","#8acbeb","#87c9eb","#83c8ea","#80c6ea","#7dc4e9","#7ac2e9","#76c0e8","#73bee8","#70bde7","#6cbbe7","#69b9e6","#66b7e6","#63b5e5","#60b3e4","#5eb1e2","#5caee1","#5aacdf","#58aade","#56a7dc","#54a5db","#52a2d9","#4fa0d8","#4d9ed6","#4b9bd5","#4999d3","#4797d2","#4594d0","#4392cf","#418fcd","#3f8dcc","#3d8bca","#3a88c9","#3886c7","#3684c6","#3481c4","#337fc1","#327cbe","#317abb","#3077b8","#2e75b5","#2d72b2","#2c70af","#2b6dac","#2a6ba9","#2969a6","#2866a3","#2664a0","#25619d","#245f9a","#235c97","#225a94","#215791","#20558e","#1e528b","#1d5088","#1c4d85","#1b4b82"]
  },
  {
    isArchived: true,
    originalName: "Amethyst Dream 264",
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><path d="M12 2 L2 10 L12 22 L22 10 Z" fill="#955DCD"/><path d="M12 2 L2 10 L12 13 Z" fill="#C7AAE6"/><path d="M12 2 L22 10 L12 13 Z" fill="#E5D8F5"/><path d="M2 10 L12 22 L12 13 Z" fill="#662789"/><path d="M22 10 L12 22 L12 13 Z" fill="#3B184D"/></svg>',
    colors: ["#1A0B1E","#1C0C20","#1D0C22","#1E0C24","#1F0D25","#200D27","#220E29","#240F2B","#25102C","#26102E","#271030","#281032","#291133","#2B1235","#2D1337","#2E133A","#30143C","#31143F","#331541","#351643","#361646","#381748","#39174B","#3B184D","#3D194F","#3F1952","#401A54","#421A57","#441B59","#461C5B","#471C5E","#491D60","#4A1D63","#4C1E65","#4E1F67","#501F6A","#51206C","#53206F","#552171","#572273","#582276","#5A2378","#5B237B","#5D247D","#5F257F","#612582","#622684","#642687","#662789","#68288B","#69288E","#6B2990","#6C2993","#6E2A95","#702B97","#722B9A","#732C9C","#752C9F","#772DA1","#792EA3","#7A2EA6","#7C2FA8","#7D2FAB","#7F30AD","#7F32AF","#7F33B2","#8035B4","#8036B7","#8038B9","#8039BC","#813BBE","#813CC1","#813EC3","#8240C4","#8443C4","#8545C5","#8747C6","#8849C7","#8A4CC7","#8B4EC8","#8C50C9","#8E52C9","#8F54CA","#9056CA","#9157CB","#9259CC","#945BCC","#955DCD","#965FCE","#9862CE","#9964CF","#9B66D0","#9C68D1","#9E6BD1","#9F6DD2","#A06FD3","#A271D3","#A373D4","#A474D4","#A576D5","#A678D6","#A87AD6","#A97CD7","#AA7ED8","#AC81D8","#AD83D9","#AF85DA","#B087DB","#B28ADB","#B38CDC","#B48EDD","#B690DD","#B792DE","#B894DE","#B995DF","#BA97E0","#BC99E0","#BD9BE1","#BE9DE2","#C09FE2","#C1A1E3","#C2A2E4","#C3A4E4","#C4A6E5","#C6A8E5","#C7AAE6","#C8ACE7","#CAAFE7","#CBB1E8","#CDB3E9","#CEB5EA","#D0B8EA","#D1BAEB","#D2BCEC","#D4BEEC","#D5C0ED","#D6C2EE","#D7C3EE","#D8C5EF","#DAC7EF","#DBC9F0","#DDCCF1","#DECEF2","#E0D0F2","#E2D3F3","#E3D6F4","#E5D8F5","#E6DAF6","#E8DDF6","#E9DFF7","#EBE1F8","#ECE3F9","#EEE6F9","#EFE8FA","#F1EAFB","#F2EDFC","#F4F0FC","#F6F2FD","#F7F4FE","#F9F7FF","#F8F5FF","#F7F2FF","#F6F0FF","#F5EEFF","#F4ECFF","#F3E9FF","#F2E7FF","#F1E4FF","#F0E2FF","#EFE0FF","#EEDDFF","#EDDBFF","#ECD8FF","#EBD6FF","#EAD4FF","#E9D1FF","#E8CFFF","#E7CCFF","#E6CAFF","#E5C7FF","#E4C5FF","#E4C2FF","#E3C0FF","#E2BDFF","#E1BAFF","#E0B7FF","#E0B5FF","#DFB2FF","#DEAFFF","#DDACFF","#DCAAFF","#DBA7FF","#DAA5FF","#D9A2FF","#D89FFF","#D79CFF","#D69AFF","#D597FF","#D494FF","#D392FF","#D28FFF","#D28CFF","#D18AFF","#D088FF","#CF85FF","#CE82FF","#CD80FF","#CC7EFF","#CC7BFF","#CB78FF","#CA76FF","#C973FF","#C870FF","#C76EFF","#C66BFF","#C568FF","#C466FF","#C363FF","#C260FF","#C25EFF","#C15CFF","#C059FF","#BF56FF","#BE54FF","#BE52FF","#BD4FFF","#BC4CFF","#BB4AFF","#B949FD","#B747FB","#B646F9","#B444F7","#B243F5","#B042F3","#AF42F0","#AD41EE","#AC41EB","#AA40E9","#A83FE7","#A63EE4","#A53EE2","#A33DDF","#A13CDD","#9F3BDB","#9E3BD8","#9C3AD6","#9B3AD3","#9939D1","#9738CF","#9538CC","#9437CA","#9237C7","#9036C5","#8E35C3","#8D35C0","#8B34BE","#8A34BB","#8833B9","#8532BA","#8231BB","#8030BC","#7D30BD","#7A2FBE","#772EBF"]
  },

  {
    originalName: "Ancient Mythos 64",
    isArchived: true,
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><text x="50%" y="50%" dominant-baseline="central" text-anchor="middle" font-size="18">🏺</text></svg>',
                    colors: (function() {
        const orig = ["#0D0906","#1A1512","#2B221E","#3E3029","#564135","#705442","#8A6952","#A68064","#C39A77","#DFB68F","#FBE3B8","#D4AF37","#AA8222","#8B0000","#660000","#4A0404","#2E0E02","#1E2A3A","#2B3C53","#3C516D","#4F6889","#504136","#362A21","#1E1610"];
        function hexToRgb(h) { return [parseInt(h.slice(1,3), 16), parseInt(h.slice(3,5), 16), parseInt(h.slice(5,7), 16)]; }
        function rgbToHex(r, g, b) { return "#" + [r, g, b].map(x => Math.round(x).toString(16).padStart(2, '0').toUpperCase()).join(''); }
        const rgbs = orig.map(hexToRgb);
        const dists = [];
        let totalDist = 0;
        for (let i = 0; i < rgbs.length - 1; i++) {
            let d = Math.sqrt(Math.pow(rgbs[i+1][0] - rgbs[i][0], 2) + Math.pow(rgbs[i+1][1] - rgbs[i][1], 2) + Math.pow(rgbs[i+1][2] - rgbs[i][2], 2));
            if (d === 0) d = 0.1; 
            dists.push(d);
            totalDist += d;
        }
        const out = [];
        for (let i = 0; i < 64; i++) {
            if (i === 0) { out.push(orig[0]); continue; }
            if (i === 63) { out.push(orig[orig.length - 1]); continue; }
            let targetDist = (i / 63) * totalDist;
            let accum = 0;
            let s = 0;
            while (s < dists.length - 1 && accum + dists[s] <= targetDist) {
                accum += dists[s];
                s++;
            }
            let progress = (targetDist - accum) / dists[s];
            progress = Math.max(0, Math.min(1, progress));
            let c1 = rgbs[s];
            let c2 = rgbs[s+1];
            let r = c1[0] + (c2[0] - c1[0]) * progress;
            let g = c1[1] + (c2[1] - c1[1]) * progress;
            let b = c1[2] + (c2[2] - c1[2]) * progress;
            out.push(rgbToHex(r, g, b));
        }
        return out;
    })()
  },

  {
    originalName: "Lilac Noir",
    isArchived: true, 
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><path fill="#B888B3" d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    colors: ["#000000","#0A0A0A","#141414","#1E1E1E","#282828","#323232","#3D3D3D","#474747","#514E53","#5C5360","#67596D","#725E7A","#7E6387","#896994","#946EA1","#A075AB","#AD7FAF","#BB88B3","#C891B6","#D69BBA","#E4A4BE","#F1AEC1","#FFB7C5"]
  },
  { 
    originalName: "Brown Noise",
    isArchived: true, 
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><polygon points="7,3 17,3 21,21 3,21" style="fill:#FFD700;" /></svg>', 
    colors: ["#3E2F00","#523F00","#665000","#7A6000","#8E7000","#A28000","#B69000","#CAA000","#DEB000","#F2C000","#F4C306","#F6C70C","#F8CA12","#FACC18","#FCD01E","#FED324","#FFD52A","#FFD700","#FFD730","#FFD936","#FFDB3C","#FFDD42","#FFDF48","#FFE14E","#FFE354"] 
  },
  {
    originalName: "Healing",
    isArchived: true,
    emoji: '✨',
    colors: ["#1A3A3A","#FFFFFF","#FADADD","#F9C6C5","#F7A3A2","#E88282","#FFDAB9","#FFC3A0","#FFFACD","#FAFAD2","#FFDEAD","#F3D6A3","#DEB887","#D2B48C","#F0FFF0","#D3F2D3","#B3E0B3","#98D8AA","#77C38B","#58A16F","#AFEEEE","#A5E1E1","#80D0C7","#64BDB3","#48A9A6","#3E8E7E","#E0FFFF","#CDEAF5","#B0E0E6","#87CEEB","#64A6C4","#4682B4","#E6E6FA","#D8BFD8","#C3B1E1","#B19CD9","#9370DB","#7A68A6","#F5F5DC","#F5DEB3","#D3D3D3","#C0C0C0","#A9A9A9","#808080"]
  },
  {
    originalName: "Ice Palace",
    isArchived: true,
    emoji: '🏰',
    colors: ["#F0FFFF","#E0FFFF","#AFEEEE","#7FFFD4","#40E0D0","#48D1CC","#00CED1","#5F9EA0","#20B2AA","#008B8B","#008080","#87CEEB","#87CEFA","#ADD8E6","#B0E0E6","#00BFFF","#1E90FF","#6495ED","#4682B4","#5F9EA0","#B0C4DE","#CAE1FF","#ACD6FF","#6CACFF","#4A708B"]
  },
  {
    originalName: "Sahara",
    isArchived: true,
    emoji: '🏜️',
    colors: ["#F4E1A1","#E2C275","#CDA434","#B68900","#E59866","#CA6F1E","#F5CBA7","#EDBB99","#E67E22","#D35400","#BA4A00","#A04000","#873600","#784212","#6E2C00","#935116","#B9770E","#9C640C","#7E5109","#5D6D7E","#34495E","#2C3E50","#212F3C"]
  },
  {
    originalName: "Behind Eyelids",
    isArchived: true,
    emoji: '🌑',
    colors: ["#000000","#0a000f","#11001a","#180024","#1f0033","#002233","#00334d","#004466","#005577","#1a664d","#33664d","#4d664d","#66334d","#804d66","#996680","#b28099","#cc99b2","#e6b2cc","#ffcc99","#ffddaa","#ffeedd","#e6e6ff","#d9e6ff","#cce6ff"]
  },
  {
    originalName: "Golden, Silver, Blue",
    isArchived: true, 
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><defs><linearGradient id="goldHeartGrad" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#FFF9E9"/><stop offset="50%" stop-color="#FFD700"/><stop offset="100%" stop-color="#B8860B"/></linearGradient></defs><path fill="url(#goldHeartGrad)" d="M12,21.35L10.55,20.03C5.4,15.36 2,12.27 2,8.5C2,5.41 4.42,3 7.5,3C9.24,3 10.91,3.81 12,5.08C13.09,3.81 14.76,3 16.5,3C19.58,3 22,5.41 22,8.5C22,12.27 18.6,15.36 13.45,20.03L12,21.35Z" /></svg>', 
    colors: ["#000000","#030201","#050401","#080602","#0a0802","#0d0a02","#0f0c03","#120e03","#141105","#171305","#1a1506","#1c1807","#1f1a08","#221c09","#251f09","#28210a","#2b240b","#2e260c","#31290d","#352c0e","#382f0f","#3c3210","#3f3511","#433812","#463a13","#4b3e14","#4f4115","#524416","#554618","#5a4a19","#5f4e1b","#62511c","#65531d","#6a571f","#6f5b21","#725e22","#766123","#7c6625","#826b27","#856d28","#887029","#8e752b","#947a2c","#987d2e","#9b8030","#a58834","#af9038","#b9993c","#c4a241","#ceab46","#d9b44b","#e4bd50","#efc756","#f7cf5c","#ffd763","#ffdb70","#ffde7d","#ffe189","#ffe598","#ffe8a6","#ffecb3","#fff2ce","#fff9e9","#ffffff","#f5f5f5","#ebebeb","#e0e0e0","#d6d6d6","#cccccc","#c2c2c2","#b8b8b8","#adadad","#a3a3a3","#999999","#8f8f8f","#858585","#7a7a7a","#707070","#666666","#5c5c5c","#555466","#4e4b73","#474280","#3f398c","#372f99","#2f25a3","#281ca8","#2214a6","#1c0e9c","#160a8c","#12077a","#0d0466","#090252","#06013d","#030029","#010014"]
  },
  {
    originalName: "Ancient Mythos 264",
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><g transform="translate(0 4) scale(.82)"><text x="50%" y="50%" dominant-baseline="central" text-anchor="middle" font-size="18">🏺</text></g><g fill="none" stroke="#F5E3AF" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round"><path d="M15.4 2.1q1.7-.2 3 1.3 1.3-1.5 3-1.3"/><path d="M17.6 5.3q1.4-.1 2.6 1.2 1.2-1.3 2.6-1.2"/></g></svg>',
                colors: (function() {
        const orig = [
            "#0D0906", "#1A1512", "#2B221E", "#3E3029", "#564135", "#705442", 
            "#8A6952", "#A68064", "#C39A77", "#DFB68F", "#FBE3B8", "#D4AF37", 
            "#AA8222", "#8B0000", "#660000", "#4A0404", "#2E0E02", "#1E2A3A", 
            "#2B3C53", "#3C516D", "#4F6889", "#504136", "#362A21", "#1E1610"
        ];
        
        function hexToRgb(h) {
            return [parseInt(h.slice(1,3), 16), parseInt(h.slice(3,5), 16), parseInt(h.slice(5,7), 16)];
        }
        
        function rgbToHex(r, g, b) {
            return "#" + [r, g, b].map(x => Math.round(x).toString(16).padStart(2, '0').toUpperCase()).join('');
        }
        
        const rgbs = orig.map(hexToRgb);
        const dists = [];
        let totalDist = 0;
        
        for (let i = 0; i < rgbs.length - 1; i++) {
            let d = Math.sqrt(Math.pow(rgbs[i+1][0] - rgbs[i][0], 2) + 
                              Math.pow(rgbs[i+1][1] - rgbs[i][1], 2) + 
                              Math.pow(rgbs[i+1][2] - rgbs[i][2], 2));
            if (d === 0) d = 0.1;
            dists.push(d);
            totalDist += d;
        }
        
        const out = [];
        for (let i = 0; i < 264; i++) {
            if (i === 0) { out.push(orig[0]); continue; }
            if (i === 263) { out.push(orig[orig.length - 1]); continue; }
            
            let targetDist = (i / 263) * totalDist;
            let accum = 0;
            let s = 0;
            
            while (s < dists.length - 1 && accum + dists[s] <= targetDist) {
                accum += dists[s];
                s++;
            }
            
            let progress = (targetDist - accum) / dists[s];
            progress = Math.max(0, Math.min(1, progress));
            
            let c1 = rgbs[s];
            let c2 = rgbs[s+1];
            
            let r = c1[0] + (c2[0] - c1[0]) * progress;
            let g = c1[1] + (c2[1] - c1[1]) * progress;
            let b = c1[2] + (c2[2] - c1[2]) * progress;
            
            out.push(rgbToHex(r, g, b));
        }
        return out;
    })()
},
  {
    originalName: "Obsidian Soul",
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><path fill="none" stroke="#9C6CC7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M7 4h10l-5 7 5 9H7l5-9z"/></svg>',
    isArchived: true, 
    colors: ["#050505","#0D0B14","#13111C","#1A1626","#221C31","#2B223C","#352848","#3F2F55","#4B3663","#573E72","#644682","#714F92","#7F58A3","#8D62B5","#9C6CC7","#AB77DA","#BB82ED","#CC8EFF","#D59FFF","#DEB0FF","#E7C1FF","#F0D2FF","#FFFFFF"]
  },
  {
    originalName: "Golden & Silver ENH",
    isArchived: true, 
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><defs><linearGradient id="zenGS" x1="0%" y1="100%" x2="100%" y2="0%"><stop offset="0%" stop-color="#999999"/><stop offset="50%" stop-color="#FFD700"/><stop offset="100%" stop-color="#FFFFFF"/></linearGradient></defs><path d="M12 22C17.5 22 22 17.5 22 12C22 6.5 17.5 2 12 2C6.5 2 2 6.5 2 12C2 15.5 4 18.5 7 20.5" fill="none" stroke="#5A5A5F" stroke-width="1.2" stroke-linecap="round" opacity="0.5"/><ellipse cx="9.5" cy="17" rx="4" ry="2.8" transform="rotate(-20 9.5 17)" fill="url(#zenGS)"/><path d="M 13 16.5 Q 14 10 13 4" fill="none" stroke="url(#zenGS)" stroke-width="2.2" stroke-linecap="round"/><path d="M 13 4 Q 19 4 19 10 Q 19 12 17 14 Q 20 9 14.5 5" fill="url(#zenGS)"/></svg>',
    colors: (function() {
        const stops = [{pos:0,r:0,g:0,b:0},{pos:30,r:56,g:47,b:15},{pos:60,r:155,g:128,b:48},{pos:90,r:255,g:215,b:99},{pos:115,r:255,g:255,b:255},{pos:140,r:192,g:192,b:192},{pos:165,r:90,g:90,b:95},{pos:195,r:35,g:20,b:55},{pos:225,r:10,g:15,b:30},{pos:255,r:0,g:0,b:0}];
        const out = [];
        for (let i = 0; i < 256; i++) {
            let s = 0;
            while (s < stops.length - 2 && i >= stops[s+1].pos) { s++; }
            const start = stops[s];
            const end = stops[s+1];
            const segmentLen = end.pos - start.pos;
            const progress = segmentLen === 0 ? 0 : (i - start.pos) / segmentLen;
            const ease = progress * progress * (3 - 2 * progress); 
            const r = Math.round(start.r + (end.r - start.r) * ease);
            const g = Math.round(start.g + (end.g - start.g) * ease);
            const b = Math.round(start.b + (end.b - start.b) * ease);
            out.push('#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join(''));
        }
        // Keep the original darkest entry unique after rounding.
        out[1] = '#010000';
        out[253] = '#000100';
        out[254] = '#010001';
        out[255] = '#010101';
        return out;
    })()
  },

  {
    originalName: "Ice & Fire 64",
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10a8.25 8.25 0 0 1 16 0" stroke="#FF8800" stroke-width="1.7"/><path d="M4 14a8.25 8.25 0 0 0 16 0" stroke="#6EBFED" stroke-width="1.7"/><path d="M7.5 8.5Q12 12 16.5 8.5" stroke="#FFEA00" stroke-width="1.25"/><path d="M7.5 15.5Q12 12 16.5 15.5" stroke="#D1F4FF" stroke-width="1.25"/><path d="M12 9.5l2.5 2.5-2.5 2.5-2.5-2.5Z" fill="#FFFFFF" stroke="none"/></svg>',
    
    colors: (function() {
        // צבעי העוגן: ממעמקי הקרח (כחול כהה) אל שיא החום (לבן) וממשיך אל מעמקי האש (אדום-שחור)
        const orig = [
            "#020813", // חושך קפוא / Night's Watch
            "#082554", // כחול עמוק
            "#124E8F", // כחול קרח
            "#2A82C9", // תכלת עז
            "#6EBFED", // תכלת בהיר
            "#D1F4FF", // שלג בוהק
            "#FFFFFF", // נקודת המפגש - אש לבנה
            "#FFEA00", // זהב / צהוב אש
            "#FF8800", // כתום בוער
            "#E62E00", // אדום להבה
            "#8A0A03", // דם ואdש
            "#240101"  // גחלים לוחשות / חושך
        ];
        
        function hexToRgb(h) { return [parseInt(h.slice(1,3), 16), parseInt(h.slice(3,5), 16), parseInt(h.slice(5,7), 16)]; }
        function rgbToHex(r, g, b) { return "#" + [r, g, b].map(x => Math.round(x).toString(16).padStart(2, '0').toUpperCase()).join(''); }
        
        const rgbs = orig.map(hexToRgb);
        const dists = [];
        let totalDist = 0;
        
        for (let i = 0; i < rgbs.length - 1; i++) {
            let d = Math.sqrt(Math.pow(rgbs[i+1][0] - rgbs[i][0], 2) + Math.pow(rgbs[i+1][1] - rgbs[i][1], 2) + Math.pow(rgbs[i+1][2] - rgbs[i][2], 2));
            if (d === 0) d = 0.1;
            dists.push(d);
            totalDist += d;
        }
        
        const out = [];
        for (let i = 0; i < 64; i++) {
            if (i === 0) { out.push(orig[0]); continue; }
            if (i === 63) { out.push(orig[orig.length - 1]); continue; }
            
            let targetDist = (i / 63) * totalDist;
            let accum = 0;
            let s = 0;
            
            while (s < dists.length - 1 && accum + dists[s] <= targetDist) {
                accum += dists[s];
                s++;
            }
            
            let progress = (targetDist - accum) / dists[s];
            progress = Math.max(0, Math.min(1, progress));
            
            let c1 = rgbs[s];
            let c2 = rgbs[s+1];
            
            let r = c1[0] + (c2[0] - c1[0]) * progress;
            let g = c1[1] + (c2[1] - c1[1]) * progress;
            let b = c1[2] + (c2[2] - c1[2]) * progress;
            
            out.push(rgbToHex(r, g, b));
        }
        return out;
    })()
  },

  
  {
    originalName: "Opaline Trance 264",
    isArchived: true,
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5Q23 12 12 21.5Q1 12 12 2.5Z" stroke="#B68CFF" stroke-width="1.5"/><ellipse cx="12" cy="12" rx="9" ry="3.5" transform="rotate(-30 12 12)" stroke="#55E6DE" stroke-width="1.25"/><path d="M5 5.5Q12 2 19 18.5" stroke="#FF78C8" stroke-width="1.25"/><circle cx="12" cy="12" r="1.6" fill="#FFF1C7" stroke="none"/></svg>',

    colors: (function() {

        // Hue intentionally goes beyond 360.
        // This forces the gradient to travel in the desired direction
        // around the color wheel instead of taking shortcuts.
        const stops = [
            { pos:   0, h: 248, s: 70, l:  4 }, // Deep cosmic black
            { pos:  20, h: 262, s: 82, l: 10 }, // Midnight indigo
            { pos:  42, h: 282, s: 88, l: 22 }, // Deep violet
            { pos:  64, h: 310, s: 88, l: 38 }, // Orchid
            { pos:  86, h: 338, s: 94, l: 56 }, // Hypnotic pink
            { pos: 108, h: 378, s: 96, l: 64 }, // Coral glow
            { pos: 128, h: 414, s: 92, l: 72 }, // Golden nectar
            { pos: 148, h: 432, s: 72, l: 90 }, // Opal light
            { pos: 168, h: 525, s: 70, l: 82 }, // Mint pearl
            { pos: 188, h: 548, s: 90, l: 62 }, // Aqua
            { pos: 210, h: 580, s: 92, l: 48 }, // Electric blue
            { pos: 232, h: 610, s: 86, l: 24 }, // Sapphire
            { pos: 250, h: 628, s: 78, l: 10 }, // Indigo dusk
            { pos: 263, h: 608, s: 70, l:  4 }  // Back into darkness
        ];

        function hslToRgb(h, s, l) {
            h = ((h % 360) + 360) % 360;
            s /= 100;
            l /= 100;

            const c = (1 - Math.abs(2 * l - 1)) * s;
            const x = c * (1 - Math.abs((h / 60) % 2 - 1));
            const m = l - c / 2;

            let r = 0, g = 0, b = 0;

            if (h < 60)       [r, g, b] = [c, x, 0];
            else if (h < 120) [r, g, b] = [x, c, 0];
            else if (h < 180) [r, g, b] = [0, c, x];
            else if (h < 240) [r, g, b] = [0, x, c];
            else if (h < 300) [r, g, b] = [x, 0, c];
            else              [r, g, b] = [c, 0, x];

            return [
                Math.round((r + m) * 255),
                Math.round((g + m) * 255),
                Math.round((b + m) * 255)
            ];
        }

        function rgbToHex(r, g, b) {
            return "#" + [r, g, b]
                .map(v => Math.max(0, Math.min(255, v))
                .toString(16)
                .padStart(2, "0"))
                .join("")
                .toUpperCase();
        }

        const out = [];

        for (let i = 0; i < 264; i++) {

            let s = 0;

            while (
                s < stops.length - 2 &&
                i >= stops[s + 1].pos
            ) {
                s++;
            }

            const start = stops[s];
            const end = stops[s + 1];

            const segmentLength = end.pos - start.pos;

            let progress = segmentLength === 0
                ? 0
                : (i - start.pos) / segmentLength;

            progress = Math.max(0, Math.min(1, progress));

            // Smoothstep = softer, almost liquid movement
            const ease = progress * progress * (3 - 2 * progress);

            const h = start.h + (end.h - start.h) * ease;
            const sat = start.s + (end.s - start.s) * ease;
            const light = start.l + (end.l - start.l) * ease;

            const [r, g, b] = hslToRgb(h, sat, light);

            out.push(rgbToHex(r, g, b));
        }

        // Keep the original darkest entry unique after rounding.
        out[263] = '#060311';
        return out;
    })()
},


{
  originalName: "Bioluminescent Abyss 264",
  isArchived: true,
iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><path d="M5 12C5 7.6 8.1 4 12 4s7 3.6 7 8H5Z" style="fill:#00DDEB;" /><path d="M7 12v5c0 2 2 2 2 0v-3M12 12v7M17 12v5c0 2-2 2-2 0v-3" style="fill:none;stroke:#36FF9B;stroke-width:1.5;stroke-linecap:round;" /><circle cx="9" cy="9" r="1" style="fill:#DFFFFF;" /><circle cx="14.5" cy="8" r="0.8" style="fill:#8A70FF;" /></svg>',

colors: (function() {

      const stops = [
          { pos:   0, h: 220, s: 68, l:  3 }, // Abyss
          { pos:  18, h: 207, s: 84, l:  9 }, // Deep ocean
          { pos:  40, h: 193, s: 94, l: 20 }, // Bioluminescent blue
          { pos:  62, h: 180, s: 96, l: 34 }, // Cyan
          { pos:  84, h: 160, s: 86, l: 42 }, // Emerald sea
          { pos: 106, h: 132, s: 82, l: 48 }, // Living green
          { pos: 126, h:  92, s: 88, l: 56 }, // Electric lime
          { pos: 145, h:  62, s: 96, l: 68 }, // Acid sunlight
          { pos: 163, h:  48, s: 72, l: 88 }, // Lunar gold
          { pos: 181, h:  25, s: 94, l: 64 }, // Amber
          { pos: 201, h:  -8, s: 88, l: 50 }, // Crimson
          { pos: 220, h: -38, s: 86, l: 44 }, // Hot magenta
          { pos: 238, h: -66, s: 82, l: 28 }, // Deep violet
          { pos: 252, h:-103, s: 76, l: 10 }, // Midnight indigo
          { pos: 263, h:-140, s: 68, l:  3 }  // Abyss again
      ];

      function hslToRgb(h, s, l) {
          h = ((h % 360) + 360) % 360;
          s /= 100;
          l /= 100;

          const c = (1 - Math.abs(2 * l - 1)) * s;
          const x = c * (1 - Math.abs((h / 60) % 2 - 1));
          const m = l - c / 2;

          let r = 0, g = 0, b = 0;

          if (h < 60)       [r, g, b] = [c, x, 0];
          else if (h < 120) [r, g, b] = [x, c, 0];
          else if (h < 180) [r, g, b] = [0, c, x];
          else if (h < 240) [r, g, b] = [0, x, c];
          else if (h < 300) [r, g, b] = [x, 0, c];
          else              [r, g, b] = [c, 0, x];

          return [
              Math.round((r + m) * 255),
              Math.round((g + m) * 255),
              Math.round((b + m) * 255)
          ];
      }

      function rgbToHex(r, g, b) {
          return "#" + [r, g, b]
              .map(v => Math.max(0, Math.min(255, v))
              .toString(16)
              .padStart(2, "0"))
              .join("")
              .toUpperCase();
      }

      const out = [];

      for (let i = 0; i < 264; i++) {

          let s = 0;

          while (
              s < stops.length - 2 &&
              i >= stops[s + 1].pos
          ) {
              s++;
          }

          const start = stops[s];
          const end = stops[s + 1];

          const segmentLength = end.pos - start.pos;

          let progress = segmentLength === 0
              ? 0
              : (i - start.pos) / segmentLength;

          progress = Math.max(0, Math.min(1, progress));

          const ease = progress * progress * (3 - 2 * progress);

          const h = start.h + (end.h - start.h) * ease;
          const sat = start.s + (end.s - start.s) * ease;
          const light = start.l + (end.l - start.l) * ease;

          const [r, g, b] = hslToRgb(h, sat, light);

          out.push(rgbToHex(r, g, b));
      }

      // Keep the original darkest entry unique after rounding.
      out[1] = '#03060D';
      out[263] = '#02060E';
      return out;
  })()
},

{
  originalName: "Blue Hypnosis 264",
  iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><circle cx="12" cy="12" r="9" style="fill:#071C4D;" /><circle cx="12" cy="12" r="6.5" style="fill:#075CE5;" /><circle cx="12" cy="12" r="4" style="fill:#42A5FF;" /><circle cx="12" cy="12" r="1.8" style="fill:#DDF4FF;" /></svg>',
  
  colors: (function() {

      const stops = [
          { pos:   0, h: 222, s: 78, l:  3 }, // כמעט שחור
          { pos:  20, h: 224, s: 82, l:  7 }, // Abyss blue
          { pos:  42, h: 226, s: 86, l: 13 }, // Midnight blue
          { pos:  64, h: 228, s: 90, l: 21 }, // Navy
          { pos:  86, h: 226, s: 94, l: 31 }, // Deep royal
          { pos: 108, h: 222, s: 96, l: 43 }, // Royal blue
          { pos: 130, h: 216, s: 98, l: 53 }, // Electric blue
          { pos: 150, h: 211, s: 96, l: 62 }, // Azure blue
          { pos: 170, h: 207, s: 92, l: 72 }, // Sky blue
          { pos: 190, h: 205, s: 86, l: 82 }, // Ice blue
          { pos: 208, h: 207, s: 74, l: 91 }, // Pale blue
          { pos: 222, h: 210, s: 68, l: 97 }, // כמעט לבן
          { pos: 238, h: 215, s: 88, l: 72 }, // חזרה לכחול
          { pos: 251, h: 222, s: 92, l: 32 }, // Deep cobalt
          { pos: 263, h: 225, s: 80, l:  4 }  // חזרה לתהום
      ];

      function hslToRgb(h, s, l) {
          h = ((h % 360) + 360) % 360;
          s /= 100;
          l /= 100;

          const c = (1 - Math.abs(2 * l - 1)) * s;
          const x = c * (1 - Math.abs((h / 60) % 2 - 1));
          const m = l - c / 2;

          let r = 0, g = 0, b = 0;

          if (h < 60)       [r, g, b] = [c, x, 0];
          else if (h < 120) [r, g, b] = [x, c, 0];
          else if (h < 180) [r, g, b] = [0, c, x];
          else if (h < 240) [r, g, b] = [0, x, c];
          else if (h < 300) [r, g, b] = [x, 0, c];
          else              [r, g, b] = [c, 0, x];

          return [
              Math.round((r + m) * 255),
              Math.round((g + m) * 255),
              Math.round((b + m) * 255)
          ];
      }

      function rgbToHex(r, g, b) {
          return "#" + [r, g, b]
              .map(v => v.toString(16).padStart(2, "0"))
              .join("")
              .toUpperCase();
      }

      const out = [];

      for (let i = 0; i < 264; i++) {
          let s = 0;

          while (
              s < stops.length - 2 &&
              i >= stops[s + 1].pos
          ) {
              s++;
          }

          const start = stops[s];
          const end = stops[s + 1];

          let t = (i - start.pos) / (end.pos - start.pos);
          t = Math.max(0, Math.min(1, t));

          // Smoothstep
          const ease = t * t * (3 - 2 * t);

          const h = start.h + (end.h - start.h) * ease;
          const sat = start.s + (end.s - start.s) * ease;
          const light = start.l + (end.l - start.l) * ease;

          const [r, g, b] = hslToRgb(h, sat, light);

          out.push(rgbToHex(r, g, b));
      }

      // Keep the original darkest entry unique after rounding.
      out[1] = '#03050E';
      out[2] = '#02050F';
      return out;
  })()
},

{
  originalName: "Glacier Pulse 264",
  iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><circle cx="12" cy="12" r="9" style="fill:#041A22;" /><circle cx="12" cy="12" r="6.5" style="fill:#0A7FA0;" /><circle cx="12" cy="12" r="4" style="fill:#4FE3F2;" /><circle cx="12" cy="12" r="1.8" style="fill:#E8FDFF;" /></svg>',
  colors: (function() {

      const stops = [
          { pos:   0, h: 198, s: 70, l:  4 }, // almost black cyan
          { pos:  18, h: 196, s: 76, l:  8 }, // abyss teal
          { pos:  40, h: 194, s: 82, l: 14 }, // deep sea
          { pos:  62, h: 192, s: 88, l: 22 }, // dark cyan
          { pos:  84, h: 190, s: 92, l: 32 }, // teal blue
          { pos: 106, h: 188, s: 96, l: 42 }, // vivid cyan
          { pos: 128, h: 186, s: 98, l: 52 }, // electric aqua
          { pos: 148, h: 184, s: 92, l: 62 }, // bright aqua
          { pos: 168, h: 186, s: 82, l: 72 }, // soft glacier
          { pos: 188, h: 190, s: 70, l: 82 }, // ice mist
          { pos: 206, h: 194, s: 58, l: 90 }, // pale frost
          { pos: 220, h: 196, s: 52, l: 97 }, // near white
          { pos: 236, h: 190, s: 82, l: 74 }, // return to aqua
          { pos: 250, h: 193, s: 90, l: 34 }, // deep cyan
          { pos: 263, h: 198, s: 72, l:  5 }  // back to darkness
      ];

      function hslToRgb(h, s, l) {
          h = ((h % 360) + 360) % 360;
          s /= 100;
          l /= 100;

          const c = (1 - Math.abs(2 * l - 1)) * s;
          const x = c * (1 - Math.abs((h / 60) % 2 - 1));
          const m = l - c / 2;

          let r = 0, g = 0, b = 0;

          if (h < 60)       [r, g, b] = [c, x, 0];
          else if (h < 120) [r, g, b] = [x, c, 0];
          else if (h < 180) [r, g, b] = [0, c, x];
          else if (h < 240) [r, g, b] = [0, x, c];
          else if (h < 300) [r, g, b] = [x, 0, c];
          else              [r, g, b] = [c, 0, x];

          return [
              Math.round((r + m) * 255),
              Math.round((g + m) * 255),
              Math.round((b + m) * 255)
          ];
      }

      function rgbToHex(r, g, b) {
          return "#" + [r, g, b]
              .map(v => v.toString(16).padStart(2, "0"))
              .join("")
              .toUpperCase();
      }

      const out = [];

      for (let i = 0; i < 264; i++) {
          let s = 0;

          while (
              s < stops.length - 2 &&
              i >= stops[s + 1].pos
          ) {
              s++;
          }

          const start = stops[s];
          const end = stops[s + 1];

          let t = (i - start.pos) / (end.pos - start.pos);
          t = Math.max(0, Math.min(1, t));

          const ease = t * t * (3 - 2 * t);

          const h = start.h + (end.h - start.h) * ease;
          const sat = start.s + (end.s - start.s) * ease;
          const light = start.l + (end.l - start.l) * ease;

          const [r, g, b] = hslToRgb(h, sat, light);

          out.push(rgbToHex(r, g, b));
      }

      return out;
  })()
},


  {
    originalName: "Mystic Void 264",
    isArchived: true,
    iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><circle cx="12" cy="12" r="9" style="fill:#08040D;" /><circle cx="12" cy="12" r="6.5" style="fill:#2A103F;" /><circle cx="12" cy="12" r="4" style="fill:#6C2FA3;" /><circle cx="12" cy="12" r="1.8" style="fill:#C59BEA;" /></svg>',
    colors: (function() {

        const stops = [
            { pos:   0, h: 275, s: 48, l:  2 },
            { pos:  18, h: 278, s: 54, l:  4 },
            { pos:  38, h: 280, s: 60, l:  7 },
            { pos:  58, h: 276, s: 66, l: 10 },
            { pos:  78, h: 272, s: 70, l: 14 },
            { pos:  98, h: 268, s: 74, l: 19 },
            { pos: 118, h: 272, s: 78, l: 25 },
            { pos: 138, h: 278, s: 76, l: 31 },
            { pos: 156, h: 284, s: 70, l: 37 },
            { pos: 174, h: 290, s: 62, l: 43 },
            { pos: 190, h: 286, s: 48, l: 50 },
            { pos: 204, h: 280, s: 38, l: 58 },
            { pos: 216, h: 276, s: 30, l: 66 },
            { pos: 228, h: 282, s: 44, l: 52 },
            { pos: 240, h: 278, s: 68, l: 34 },
            { pos: 252, h: 272, s: 72, l: 17 },
            { pos: 263, h: 276, s: 52, l:  3 }
        ];

        function hslToRgb(h, s, l) {
            h = ((h % 360) + 360) % 360;
            s /= 100;
            l /= 100;

            const c = (1 - Math.abs(2 * l - 1)) * s;
            const x = c * (1 - Math.abs((h / 60) % 2 - 1));
            const m = l - c / 2;

            let r = 0, g = 0, b = 0;

            if (h < 60)       [r, g, b] = [c, x, 0];
            else if (h < 120) [r, g, b] = [x, c, 0];
            else if (h < 180) [r, g, b] = [0, c, x];
            else if (h < 240) [r, g, b] = [0, x, c];
            else if (h < 300) [r, g, b] = [x, 0, c];
            else              [r, g, b] = [c, 0, x];

            return [
                Math.round((r + m) * 255),
                Math.round((g + m) * 255),
                Math.round((b + m) * 255)
            ];
        }

        function rgbToHex(r, g, b) {
            return "#" + [r, g, b]
                .map(v => v.toString(16).padStart(2, "0"))
                .join("")
                .toUpperCase();
        }

        const out = [];

        for (let i = 0; i < 264; i++) {
            let s = 0;

            while (
                s < stops.length - 2 &&
                i >= stops[s + 1].pos
            ) {
                s++;
            }

            const start = stops[s];
            const end = stops[s + 1];

            let t = (i - start.pos) / (end.pos - start.pos);
            t = Math.max(0, Math.min(1, t));

            const ease = t * t * (3 - 2 * t);

            const h = start.h + (end.h - start.h) * ease;
            const sat = start.s + (end.s - start.s) * ease;
            const light = start.l + (end.l - start.l) * ease;

            const [r, g, b] = hslToRgb(h, sat, light);

            out.push(rgbToHex(r, g, b));
        }

        // Keep the original darkest entry unique after rounding.
        out[1] = '#070308';
        out[2] = '#060408';
        out[3] = '#050408';
        return out;
    })()
},

{
  originalName: "Heartglow",
  isArchived: true,
  iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><text x="50%" y="52%" dominant-baseline="central" text-anchor="middle" font-size="18">🏡</text><text x="23" y="5" font-family="sans-serif" font-size="6" font-weight="bold" fill="#FFD6A5" text-anchor="end" stroke="rgba(0,0,0,0.45)" stroke-width="0.5" stroke-linejoin="round">HOME</text><text x="23" y="5" font-family="sans-serif" font-size="6" font-weight="bold" fill="#FFD6A5" text-anchor="end">HOME</text></svg>',
    colors: [
    "#3B1620","#54202A","#6D2933","#87333B","#A13E43","#BA4A4C","#D25755","#E9655F",
    "#F5766D","#FC897C","#FF9D8D","#FFB19E","#FFC4B0","#FFD5C2","#FFE4D5","#FFF1E8",

    "#4A211B","#633025","#7D402E","#985138","#B36342","#CC774D","#E48C59","#F5A066",
    "#FFB374","#FFC384","#FFD095","#FFDCA8","#FFE6BB","#FFEFD0","#FFF6E2","#FFFBF2",

    "#593718","#70491D","#885C22","#A06F27","#B8832D","#CF9735","#E3AC40","#F3C04D",
    "#FBCB5C","#FFD66D","#FFDF80","#FFE894","#FFEEA9","#FFF3BF","#FFF7D3","#FFFBE7",

    "#40251F","#583029","#713C33","#8A493D","#A45748","#BD6654","#D67661","#EB8870",
    "#F69B82","#FCAe95","#FFC0A9","#FFD1BE","#FFDFD0","#FFEAE0","#FFF3EC","#FFFAF6"
  ]
},


{
  originalName: "Northern Lights HD",
  iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><g transform="translate(0 4) scale(.82)"><circle cx="12" cy="12" r="11" fill="#030712"/><circle cx="7" cy="6" r="0.75" fill="#E5F3FF"/><circle cx="16" cy="8" r="0.5" fill="#C7D2FE"/><circle cx="12" cy="4" r="0.5" fill="#E5F3FF"/><path fill="none" stroke="#7C3AED" stroke-width="2" stroke-linecap="round" d="M3 14 Q 9 8, 14 13 T 21 9"/><path fill="none" stroke="#22C55E" stroke-width="2.5" stroke-linecap="round" d="M3 17 Q 10 10, 15 15 T 21 12"/><path fill="none" stroke="#ECFE71" stroke-width="1.5" stroke-linecap="round" d="M4 19 Q 11 12, 16 17 T 20 15"/></g><g fill="none" stroke="#F5E3AF" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round"><path d="M15.4 2.1q1.7-.2 3 1.3 1.3-1.5 3-1.3"/><path d="M17.6 5.3q1.4-.1 2.6 1.2 1.2-1.3 2.6-1.2"/></g></svg>',
  colors: (function() {
      const orig = ["#020617","#030712","#040815","#05091A","#05101F","#061826","#052E3B","#044155","#036672","#059669","#22C55E","#A3E635","#ECFE71","#E5F3FF","#C7D2FE","#A5B4FC","#818CF8","#7C3AED","#6D28D9","#5B21B6","#4C1D95","#312E81","#020617"];
      function hexToRgb(h) { return [parseInt(h.slice(1,3), 16), parseInt(h.slice(3,5), 16), parseInt(h.slice(5,7), 16)]; }
      function rgbToHex(r, g, b) { return "#" + [r, g, b].map(x => Math.round(x).toString(16).padStart(2, '0').toUpperCase()).join(''); }
      const rgbs = orig.map(hexToRgb);
      const dists = [];
      let totalDist = 0;
      for (let i = 0; i < rgbs.length - 1; i++) {
          let d = Math.sqrt(Math.pow(rgbs[i+1][0] - rgbs[i][0], 2) + Math.pow(rgbs[i+1][1] - rgbs[i][1], 2) + Math.pow(rgbs[i+1][2] - rgbs[i][2], 2));
          if (d === 0) d = 0.1;
          dists.push(d);
          totalDist += d;
      }
      const out = [];
      for (let i = 0; i < 264; i++) {
          if (i === 0) { out.push(orig[0]); continue; }
          if (i === 263) { out.push(orig[orig.length - 1]); continue; }
          let targetDist = (i / 263) * totalDist;
          let accum = 0;
          let s = 0;
          while (s < dists.length - 1 && accum + dists[s] <= targetDist) {
              accum += dists[s];
              s++;
          }
          let progress = (targetDist - accum) / dists[s];
          progress = Math.max(0, Math.min(1, progress));
          let c1 = rgbs[s];
          let c2 = rgbs[s+1];
          let r = c1[0] + (c2[0] - c1[0]) * progress;
          let g = c1[1] + (c2[1] - c1[1]) * progress;
          let b = c1[2] + (c2[2] - c1[2]) * progress;
          out.push(rgbToHex(r, g, b));
      }
      return out;
  })()
},

{
  originalName: "Baby First Gaze",
  isArchived: true,
  iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g stroke="#FFF3E0" stroke-width=".9"><path d="M7.8 7.3C7.9 3.8 10 1.5 13 1.7c3.3.2 5.4 3.3 4.8 6.1-.4 1.9-1.7 3-3.2 3.6-1.9.7-4.3-.2-5-1.9"/><path d="M8.5 7q-.6.9-1.4.8C3.9 10 2.5 14.4 4.4 18c1.5 2.9 4.8 4.8 7.7 3.8 1.5-.5 2.5-1.5 2.6-3"/><path d="M8 12.8c-.6 2.6.8 4.5 2.8 4.3 2.2-.3 3.6-2.6 4.6-.7.8 1.5.5 3.5 2.3 4 1.6.4 2.8-.5 3.2-1.8"/><path d="M12.4 8.1q.1.9.8 1.1" stroke-width=".65"/></g><path d="M8 12.8c.1 1.1 1 2 2.3 1.8 2.2-.3 3.8-2.6 5.3-1.2 1.8 1.7.5 5.7 3 5.9q1.5.1 2.3-.7" stroke="#F48FB1" stroke-width=".9"/></svg>',
  colors: (function() {
      const orig = [
          "#050510", // חושך רחם / לילה עמוק
          "#1A1A2E", // כחול עמוק מאוד
          "#2E1534", // סגול כהה עשיר
          "#4A235A", // סגול שזיף
          "#7D3C98", // סגול עז
          "#BA68C8", // סגול רך יותר
          "#F48FB1", // ורוד תמים
          "#FF8A80", // אדמדם-קורל של לחיים
          "#FFAB91", // אפרסק עדין
          "#FFCC80", // כתום חמים
          "#FFE082", // צהוב של קרן שמש
          "#FFF59D", // צהוב בהיר ושמח
          "#FFF9C4", // צהוב פסטל
          "#DCEDC8", // ירוק רך וראשוני
          "#B2DFDB", // טורקיז עדין
          "#81D4FA", // תכלת עז
          "#42A5F5", // כחול עיניים סקרניות
          "#90CAF9", // תכלת שמיים
          "#BBDEFB", // שמיים בהירים מאוד
          "#E1BEE7", // חזרה ללילך עדין
          "#F3E5F5", // סגול-ורוד חיוור מאוד
          "#FFF3E0", // שמנת עוטפת וחמימה
          "#FFFFFF"  // לבן טהור
      ];
      function hexToRgb(h) { return [parseInt(h.slice(1,3), 16), parseInt(h.slice(3,5), 16), parseInt(h.slice(5,7), 16)]; }
      function rgbToHex(r, g, b) { return "#" + [r, g, b].map(x => Math.round(x).toString(16).padStart(2, '0').toUpperCase()).join(''); }
      const rgbs = orig.map(hexToRgb);
      const dists = [];
      let totalDist = 0;
      for (let i = 0; i < rgbs.length - 1; i++) {
          let d = Math.sqrt(Math.pow(rgbs[i+1][0] - rgbs[i][0], 2) + Math.pow(rgbs[i+1][1] - rgbs[i][1], 2) + Math.pow(rgbs[i+1][2] - rgbs[i][2], 2));
          if (d === 0) d = 0.1;
          dists.push(d);
          totalDist += d;
      }
      const out = [];
      for (let i = 0; i < 264; i++) {
          if (i === 0) { out.push(orig[0]); continue; }
          if (i === 263) { out.push(orig[orig.length - 1]); continue; }
          let targetDist = (i / 263) * totalDist;
          let accum = 0;
          let s = 0;
          while (s < dists.length - 1 && accum + dists[s] <= targetDist) {
              accum += dists[s];
              s++;
          }
          let progress = (targetDist - accum) / dists[s];
          progress = Math.max(0, Math.min(1, progress));
          let c1 = rgbs[s];
          let c2 = rgbs[s+1];
          let r = c1[0] + (c2[0] - c1[0]) * progress;
          let g = c1[1] + (c2[1] - c1[1]) * progress;
          let b = c1[2] + (c2[2] - c1[2]) * progress;
          out.push(rgbToHex(r, g, b));
      }
      return out;
  })()
},

{
  originalName: "Silent Enigma",
  iconHTML: '<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);"><circle cx="12" cy="12" r="10" fill="none" stroke="#4A657A" stroke-width="0.5"/><circle cx="12" cy="12" r="6" fill="none" stroke="#8FBBDC" stroke-width="1" opacity="0.6"/><circle cx="12" cy="12" r="2" fill="#A9DBFF"/><line x1="12" y1="0" x2="12" y2="4" stroke="#4A657A" stroke-width="0.5"/><line x1="12" y1="20" x2="12" y2="24" stroke="#4A657A" stroke-width="0.5"/><line x1="0" y1="12" x2="4" y2="12" stroke="#4A657A" stroke-width="0.5"/><line x1="20" y1="12" x2="24" y2="12" stroke="#4A657A" stroke-width="0.5"/></svg>',
  colors: (function() {
      // 23 עוגנים מסתוריים: ממעמקי החושך, דרך כחול פלדה ואור בוהק, ובחזרה אל החושך
      const orig = [
          "#000000", "#030405", "#06080A", "#0B1014", "#11181E", 
          "#172129", "#1E2A34", "#263541", "#2E404E", "#374C5C", 
          "#40586B", "#4A657A", "#547389", "#5F8199", "#6A8FA9", 
          "#769DBA", "#82ACCA", "#8FBBDC", "#9CCBED", "#A9DBFF", 
          "#F2F3F4", "#FFFFFF", "#000000"
      ];
      function hexToRgb(h) { return [parseInt(h.slice(1,3), 16), parseInt(h.slice(3,5), 16), parseInt(h.slice(5,7), 16)]; }
      function rgbToHex(r, g, b) { return "#" + [r, g, b].map(x => Math.round(x).toString(16).padStart(2, '0').toUpperCase()).join(''); }
      const rgbs = orig.map(hexToRgb);
      const dists = [];
      let totalDist = 0;
      
      for (let i = 0; i < rgbs.length - 1; i++) {
          let d = Math.sqrt(Math.pow(rgbs[i+1][0] - rgbs[i][0], 2) + Math.pow(rgbs[i+1][1] - rgbs[i][1], 2) + Math.pow(rgbs[i+1][2] - rgbs[i][2], 2));
          if (d === 0) d = 0.1;
          dists.push(d);
          totalDist += d;
      }
      
      const out = [];
      for (let i = 0; i < 264; i++) {
          if (i === 0) { out.push(orig[0]); continue; }
          if (i === 263) { out.push(orig[orig.length - 1]); continue; }
          let targetDist = (i / 263) * totalDist;
          let accum = 0;
          let s = 0;
          while (s < dists.length - 1 && accum + dists[s] <= targetDist) {
              accum += dists[s];
              s++;
          }
          let progress = (targetDist - accum) / dists[s];
          progress = Math.max(0, Math.min(1, progress));
          let c1 = rgbs[s];
          let c2 = rgbs[s+1];
          let r = c1[0] + (c2[0] - c1[0]) * progress;
          let g = c1[1] + (c2[1] - c1[1]) * progress;
          let b = c1[2] + (c2[2] - c1[2]) * progress;
          out.push(rgbToHex(r, g, b));
      }
      // Keep the original darkest entry unique after rounding.
      out[263] = '#000001';
      return out;
  })()
},

{
  originalName: "Autumn into Winter 264",
  iconHTML: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);" aria-hidden="true" fill="none" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V5 M12 10L7 6 M12 13l5-5 M12 17l-5-3" stroke="#91A0A6"/><path d="M5 20h14" stroke="#D38448"/><path d="M16 3h4" stroke="#D5D7D0"/></svg>',
  isArchived: false,
  colors: [
    "#100F16", "#121017", "#131119", "#15121A", "#16131B", "#18141C", "#19161E", "#1B171F",
    "#1C1820", "#1E1921", "#1F1A23", "#211B24", "#221C25", "#241D27", "#251E28", "#271F29",
    "#28212A", "#2A212B", "#2C212C", "#2E222C", "#30222D", "#32222D", "#34232D", "#36232E",
    "#38232E", "#3A242F", "#3C242F", "#3E242F", "#402530", "#422530", "#442531", "#462531",
    "#482632", "#4A2632", "#4D2733", "#4F2833", "#522934", "#552A34", "#572B35", "#5A2C35",
    "#5C2D36", "#5F2D36", "#612E37", "#642F38", "#663038", "#693139", "#6C3239", "#6E333A",
    "#71343A", "#73353B", "#76363B", "#79373B", "#7C393B", "#7F3A3A", "#813C3A", "#843D3A",
    "#873E3A", "#8A403A", "#8D4139", "#904339", "#934439", "#954539", "#984739", "#9B4839",
    "#9E4A38", "#A14B38", "#A44C38", "#A64E38", "#A85039", "#AA5239", "#AC5439", "#AE563A",
    "#B0583A", "#B25A3A", "#B55C3B", "#B75D3B", "#B95F3B", "#BB613B", "#BD633C", "#BF653C",
    "#C1673C", "#C3693D", "#C66B3D", "#C76D3E", "#C86F3F", "#C97240", "#CB7441", "#CC7642",
    "#CD7843", "#CE7B44", "#D07D45", "#D17F46", "#D28247", "#D38448", "#D48648", "#D68949",
    "#D78B4A", "#D88D4B", "#D9904C", "#DA924E", "#DA944F", "#DA9650", "#DA9852", "#DA9B53",
    "#DA9D55", "#DA9F56", "#DAA158", "#D9A359", "#D9A65B", "#D9A85C", "#D9AA5E", "#D9AC5F",
    "#D9AE61", "#D9B062", "#D9B363", "#D9B565", "#D7B464", "#D5B263", "#D3B063", "#D1AF62",
    "#CEAD61", "#CCAC60", "#CAAA60", "#C8A85F", "#C6A75E", "#C4A55D", "#C2A45C", "#C0A25C",
    "#BDA15B", "#BB9F5A", "#B99D59", "#B79C58", "#B49A58", "#B19957", "#AE9757", "#AA9656",
    "#A79456", "#A49355", "#A09154", "#9D9054", "#9A8E53", "#968D53", "#938B52", "#908A52",
    "#8C8851", "#898651", "#858550", "#828350", "#7F824F", "#7C804F", "#797E50", "#767D50",
    "#737B50", "#707950", "#6D7850", "#6A7651", "#667451", "#637351", "#607151", "#5D6F52",
    "#5A6D52", "#576C52", "#546A52", "#516853", "#4E6753", "#4C6553", "#4B6453", "#496253",
    "#486053", "#465F54", "#455D54", "#435C54", "#425A54", "#405954", "#3F5754", "#3D5654",
    "#3C5454", "#3B5355", "#395155", "#385055", "#364E55", "#354D55", "#374F57", "#395059",
    "#3B525B", "#3C545D", "#3E555E", "#405760", "#425862", "#435A64", "#455C66", "#475D68",
    "#495F69", "#4B606B", "#4C626D", "#4E636F", "#506571", "#526773", "#546975", "#576C77",
    "#5A6E7A", "#5D717C", "#60737E", "#627681", "#657983", "#687B85", "#6B7E88", "#6E818A",
    "#71838D", "#74868F", "#768891", "#798B94", "#7C8E96", "#7F9098", "#82939B", "#85969D",
    "#88989F", "#8B9BA2", "#8E9EA4", "#91A0A6", "#95A3A9", "#98A6AB", "#9BA8AD", "#9EABB0",
    "#A1AEB2", "#A4B0B4", "#A7B3B6", "#AAB6B9", "#ADB8BB", "#B1BBBD", "#B4BEC0", "#B6BFC1",
    "#B8C1C2", "#BAC3C3", "#BCC5C4", "#BFC6C5", "#C1C8C6", "#C3CAC8", "#C5CBC9", "#C7CDCA",
    "#CACFCB", "#CCD1CC", "#CED2CD", "#D0D4CE", "#D2D6CF", "#D5D7D0", "#D7D9D1", "#D9DBD2",
    "#DADCD3", "#DCDDD4", "#DEDED5", "#DFDFD6", "#E1E1D7", "#E3E2D8", "#E4E3D9", "#E6E4DA",
    "#E8E5DB", "#E9E7DC", "#EBE8DD", "#ECE9DE", "#EEEADF", "#F0ECE0", "#F1EDE1", "#F3EEE2"
  ]
},

{
  originalName: "זוהר הגלסיות",
  iconHTML: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);" aria-hidden="true" fill="none" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 15L13 5 M7 19L18 8 M14 19l7-7" stroke="#AFCDF9"/><circle cx="13" cy="5" r="1.3" fill="#F5D8F2" stroke="none"/><circle cx="18" cy="8" r="1.3" fill="#C655AB" stroke="none"/><circle cx="21" cy="12" r="1.1" fill="#F5D8F2" stroke="none"/></svg>',
  isArchived: false,
  colors: [
    "#030510", "#040612", "#040714", "#050717", "#060819", "#06091B", "#070A1D", "#080A1F",
    "#080B22", "#090C24", "#0A0D26", "#0B0D28", "#0B0E2A", "#0C0F2C", "#0D102F", "#0E1031",
    "#0F1033", "#101035", "#111137", "#131139", "#14113B", "#15113E", "#171240", "#181242",
    "#191244", "#1B1246", "#1C1248", "#1D134A", "#1E134C", "#20134F", "#211351", "#231453",
    "#251455", "#271557", "#291559", "#2B155C", "#2D165E", "#2E1660", "#301762", "#321764",
    "#341767", "#361869", "#38186B", "#39196D", "#3B196F", "#3E1A71", "#411B73", "#441C75",
    "#471D76", "#491E78", "#4C1E7A", "#4F1F7C", "#52207E", "#55217F", "#582281", "#5A2383",
    "#5D2485", "#602586", "#632688", "#66278A", "#69288B", "#6C298C", "#702B8D", "#732C8E",
    "#762D8F", "#7A2F90", "#7D3091", "#803192", "#833293", "#873494", "#8A3595", "#8D3696",
    "#913897", "#943998", "#973B99", "#9B3D9B", "#9E3F9C", "#A2419D", "#A6439F", "#A945A0",
    "#AD47A2", "#B049A3", "#B44BA4", "#B74DA6", "#BB4FA7", "#BF51A8", "#C253AA", "#C655AB",
    "#C957AD", "#CB5AAE", "#CE5DB0", "#D160B2", "#D363B3", "#D666B5", "#D86AB7", "#DB6DB9",
    "#DE70BA", "#E073BC", "#E376BE", "#E579BF", "#E87CC1", "#EB7FC3", "#ED82C5", "#EE86C6",
    "#EF89C8", "#F08DCA", "#F191CC", "#F194CD", "#F298CF", "#F39CD1", "#F3A0D3", "#F4A3D5",
    "#F5A7D6", "#F5ABD8", "#F6AEDA", "#F7B2DC", "#F7B6DD", "#F8B9DF", "#F8BCE1", "#F7C0E3",
    "#F7C3E5", "#F7C6E7", "#F6C9E8", "#F6CCEA", "#F6CFEC", "#F5D2EE", "#F5D5F0", "#F5D8F2",
    "#F4DBF4", "#F4DEF5", "#F4E1F7", "#F3E4F9", "#F2E6FA", "#EFE5FB", "#EDE5FB", "#EAE4FB",
    "#E8E4FC", "#E5E3FC", "#E3E3FC", "#E1E2FD", "#DEE2FD", "#DCE1FD", "#D9E1FE", "#D7E0FE",
    "#D4E0FE", "#D2E0FF", "#CFDFFF", "#CBDDFE", "#C7DBFE", "#C3D8FD", "#BFD6FC", "#BBD4FB",
    "#B7D2FB", "#B3CFFA", "#AFCDF9", "#ABCBF8", "#A7C9F8", "#A3C6F7", "#9FC4F6", "#9BC2F5",
    "#97C0F5", "#93BDF4", "#8EBAF2", "#8AB7F1", "#86B3F0", "#81B0EE", "#7DADED", "#79AAEB",
    "#74A7EA", "#70A3E9", "#6BA0E7", "#679DE6", "#639AE5", "#5E97E3", "#5A93E2", "#5590E0",
    "#538DDE", "#508BDB", "#4E88D8", "#4C85D4", "#4A83D1", "#4880CE", "#467DCB", "#447BC8",
    "#4278C5", "#3F75C2", "#3D73BE", "#3B70BB", "#396DB8", "#376BB5", "#3568B2", "#3467AF",
    "#3266AC", "#3166A9", "#3065A6", "#2F64A3", "#2E63A0", "#2C639D", "#2B629A", "#2A6197",
    "#296094", "#276091", "#265F8E", "#255E8B", "#245D88", "#235E86", "#236087", "#236288",
    "#236489", "#236689", "#23688A", "#236A8B", "#226C8C", "#226E8C", "#22708D", "#22728E",
    "#22748F", "#22778F", "#227990", "#227B91", "#237E93", "#258195", "#268498", "#28889A",
    "#2A8B9D", "#2B8E9F", "#2D91A1", "#2E95A4", "#3098A6", "#319BA9", "#339FAB", "#35A2AD",
    "#36A5B0", "#38A8B2", "#3AACB4", "#3EAFB6", "#42B2B8", "#46B5BA", "#4AB9BC", "#4EBCBE",
    "#53BFC0", "#57C2C2", "#5BC5C4", "#5FC9C6", "#63CCC8", "#67CFCA", "#6BD2CB", "#6FD6CD",
    "#73D9CF", "#78DBD1", "#7DDDD2", "#81DED4", "#86E0D5", "#8BE2D7", "#8FE4D8", "#94E5DA",
    "#99E7DB", "#9EE9DD", "#A2EADE", "#A7ECE0", "#ACEEE1", "#B1F0E3", "#B5F1E4", "#BAF3E6"
  ]
},

{
  originalName: "Jade Tides 264",
  iconHTML: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);" aria-hidden="true" fill="none" stroke-linejoin="round"><path d="M12 1.7L21 6.8V17.2L12 22.3L3 17.2V6.8Z" fill="#050D22" stroke="#83D9A0" stroke-width="1.2"/><path d="M3 6.8L12 12L21 6.8M12 12V22.3" stroke="#2878B6" stroke-width="1.1"/><path d="M7 7.2L12 4.3L17 7.2L12 10.1Z" fill="#84D4E8"/><path d="M5.7 11L10 13.5V18.7L5.7 16.2Z" fill="#83D9A0"/><path d="M14 13.5L18.3 11V16.2L14 18.7Z" fill="#B2A8D7"/><path d="M10 6.9H14M7.8 14V16M16.2 14V16" stroke="#A99B66" stroke-width="1.1" stroke-linecap="round"/></svg>',
  isArchived: false,
  colors: [
    "#050D22", "#061028", "#07132D", "#081733", "#081A38", "#091D3E", "#0A2043", "#0B2349",
    "#0C264E", "#0D2A54", "#0D2D5A", "#0E305F", "#0F3365", "#10366A", "#113970", "#123D75",
    "#13407B", "#154580", "#164A84", "#184E89", "#1A538E", "#1C5893", "#1D5C98", "#1F619D",
    "#2166A2", "#236AA7", "#246FAC", "#2674B1", "#2878B6", "#2A7DBA", "#2B82BF", "#2D86C4",
    "#348CC7", "#3A91C9", "#4097CC", "#469DCE", "#4CA2D1", "#53A8D4", "#59ADD6", "#5FB3D9",
    "#65B8DB", "#6BBEDE", "#72C3E1", "#78C9E3", "#7ECFE6", "#84D4E8", "#8ADAEB", "#88D6E7",
    "#81CDDE", "#79C4D5", "#71BACC", "#6AB1C3", "#62A8BA", "#5A9EB1", "#5395A8", "#4B8C9F",
    "#438296", "#3C798E", "#346F85", "#2C667C", "#245D73", "#1D536A", "#164B62", "#154E63",
    "#145164", "#135464", "#125765", "#115A66", "#105D66", "#106067", "#0F6368", "#0E6668",
    "#0D6869", "#0C6B6A", "#0B6E6B", "#0A716B", "#09746C", "#08776D", "#0A7C6F", "#0E8172",
    "#128676", "#168C79", "#1A917C", "#1E9780", "#219C83", "#25A286", "#29A78A", "#2DAC8D",
    "#31B290", "#34B793", "#38BD97", "#3CC29A", "#40C89D", "#45CCA0", "#4ECEA0", "#57D0A0",
    "#60D2A0", "#69D4A0", "#72D6A0", "#7AD8A0", "#83D9A0", "#8CDBA1", "#95DDA1", "#9EDFA1",
    "#A7E1A1", "#B0E3A1", "#B9E5A1", "#C2E7A1", "#CBE8A1", "#C7E49E", "#BDDD9A", "#B3D595",
    "#A9CE91", "#9FC78D", "#95C089", "#8BB884", "#81B180", "#77AA7C", "#6DA378", "#639B73",
    "#59946F", "#508D6B", "#468667", "#3C7F62", "#34785F", "#32735D", "#306E5C", "#2E695B",
    "#2C6459", "#2A5F58", "#285A57", "#265555", "#254F54", "#234A52", "#214551", "#1F4050",
    "#1D3B4E", "#1B364D", "#19314C", "#172C4A", "#1B2C4D", "#202E51", "#253054", "#2A3158",
    "#2F335C", "#343560", "#393663", "#3E3867", "#433A6B", "#483B6F", "#4D3D72", "#523F76",
    "#57407A", "#5C427E", "#614481", "#664786", "#6C4D8B", "#715490", "#765A96", "#7B619B",
    "#8067A1", "#856EA6", "#8A74AC", "#8F7BB1", "#9481B6", "#9988BC", "#9E8EC1", "#A394C7",
    "#A89BCC", "#ADA1D2", "#B2A8D7", "#ABA4D3", "#A29ECC", "#9998C6", "#9092C0", "#878CB9",
    "#7E86B3", "#7480AC", "#6B7AA6", "#6274A0", "#596E99", "#506893", "#46628C", "#3D5C86",
    "#345680", "#2B5079", "#254F76", "#24567B", "#235D7F", "#226483", "#216C87", "#20738B",
    "#1F7A8F", "#1E8293", "#1D8997", "#1C909B", "#1B989F", "#1A9FA3", "#19A6A7", "#18AEAB",
    "#17B5AF", "#16BCB4", "#21C0B5", "#2DC3B6", "#3AC6B7", "#46C9B8", "#53CCB9", "#5FD0BA",
    "#6BD3BB", "#78D6BC", "#84D9BD", "#91DCBE", "#9DDFBF", "#A9E3C0", "#B6E6C0", "#C2E9C1",
    "#CFECC2", "#D5ECC0", "#D4E7BA", "#D3E2B4", "#D2DDAD", "#D1D8A7", "#CFD3A0", "#CECF9A",
    "#CDCA94", "#CCC58D", "#CAC087", "#C9BB80", "#C8B67A", "#C7B174", "#C6AC6D", "#C4A767",
    "#C3A260", "#BBA062", "#B29D64", "#A99B66", "#A09968", "#97966A", "#8E946C", "#85916E",
    "#7C8F70", "#738D72", "#6A8A75", "#618877", "#588579", "#50837B", "#47817D", "#3E7E7F",
    "#387A7E", "#35747A", "#326E75", "#306871", "#2D626D", "#2B5C68", "#285764", "#255160",
    "#234B5B", "#204557", "#1D3F53", "#1B394E", "#18334A", "#152D46", "#132741", "#10213D"
  ]
},

{
  originalName: "Tibetan Turquoise Gold 264",
  iconHTML: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);" aria-hidden="true" fill="none" stroke-linejoin="round"><path d="M12 1.6L16 5.6H18.4V8L22.4 12L18.4 16V18.4H16L12 22.4L8 18.4H5.6V16L1.6 12L5.6 8V5.6H8Z" fill="#061C25" stroke="#EACB73" stroke-width="1.15"/><path d="M12 4.7L19.3 12L12 19.3L4.7 12Z" stroke="#3BB9B8" stroke-width="1.5"/><path d="M8.3 8.3H15.7V15.7H8.3Z" stroke="#EACB73" stroke-width="1.1"/><path d="M12 7.1L16.9 12L12 16.9L7.1 12Z" fill="#3BB9B8"/><path d="M12 9.7L14.3 12L12 14.3L9.7 12Z" fill="#EACB73"/><path d="M12 2V3.5M20.5 12H22M12 20.5V22M2 12H3.5" stroke="#B4A55F" stroke-width="1.2"/></svg>',
  isArchived: true,
  colors: [
    "#061C25", "#061E27", "#061F29", "#06212A", "#06222C", "#06242E", "#072530", "#072731",
    "#072833", "#072A34", "#072B36", "#072D39", "#072F3A", "#07303C", "#07323D", "#073440",
    "#083541", "#083643", "#083844", "#083946", "#083B47", "#083C4A", "#083E4B", "#083F4D",
    "#08414E", "#084351", "#084553", "#084655", "#084856", "#084958", "#084A5A", "#084C5B",
    "#084D5D", "#084F5E", "#085161", "#085363", "#085465", "#085666", "#085768", "#08586A",
    "#085A6B", "#085B6D", "#085D6F", "#085F71", "#086173", "#086275", "#086476", "#086578",
    "#086779", "#08687B", "#086A7C", "#086B7E", "#096D7F", "#096E81", "#097083", "#097284",
    "#097485", "#097587", "#097788", "#09788A", "#097A8B", "#0A7B8D", "#0A7D8E", "#0A7E90",
    "#0A8092", "#0A8293", "#0A8494", "#0A8596", "#0A8797", "#0A8899", "#0B8A9A", "#0B8B9C",
    "#0B8D9D", "#0B8E9F", "#0B90A1", "#0C92A2", "#0E93A2", "#0F95A3", "#1196A4", "#1297A5",
    "#1398A6", "#159AA6", "#179BA7", "#189DA8", "#1A9EA9", "#1BA0AA", "#1CA1AB", "#1EA2AB",
    "#1FA3AC", "#21A5AD", "#22A6AE", "#24A7AE", "#25A8AF", "#27AAB0", "#28ACB1", "#29ADB2",
    "#2BAEB3", "#2DB0B3", "#2EB1B4", "#2FB2B5", "#31B3B6", "#32B5B7", "#34B6B7", "#37B7B8",
    "#39B8B8", "#3BB9B8", "#3EB9B8", "#40BAB8", "#42BBB8", "#45BCB9", "#48BCB9", "#4ABDB9",
    "#4DBEB9", "#50BFB9", "#52C0B9", "#55C0B9", "#57C1B9", "#59C2B9", "#5CC2B9", "#5FC3B9",
    "#61C4B9", "#64C5BA", "#67C6BA", "#6AC6BA", "#6CC7BA", "#6EC8BA", "#71C8BA", "#73C9BA",
    "#75C8B8", "#77C7B6", "#79C6B4", "#7BC5B2", "#7EC4AF", "#80C3AD", "#83C2AA", "#85C1A8",
    "#87C0A6", "#89BFA4", "#8CBEA1", "#8EBD9F", "#90BC9D", "#92BB9B", "#95BA98", "#97B996",
    "#99B894", "#9AB792", "#9BB790", "#9CB68F", "#9DB58D", "#9EB58B", "#9FB489", "#A0B386",
    "#A1B285", "#A2B283", "#A2B181", "#A4B07F", "#A5AF7C", "#A6AE7A", "#A8AE77", "#A9AD75",
    "#AAAC72", "#ACAB6F", "#ADAA6E", "#ADA96C", "#AEA96A", "#AFA868", "#B0A766", "#B1A764",
    "#B2A662", "#B3A561", "#B4A55F", "#B5A45C", "#B6A35B", "#B7A358", "#B8A256", "#B9A254",
    "#BAA252", "#BAA150", "#BBA14E", "#BCA04D", "#BDA04B", "#BE9F47", "#BF9F45", "#C09E44",
    "#C19E42", "#C19D40", "#C29D3E", "#C39C3C", "#C49C3A", "#C59B38", "#C79C36", "#C89D37",
    "#C99E38", "#CA9F39", "#CBA03A", "#CCA13B", "#CDA23C", "#CEA33D", "#CFA43E", "#D0A53F",
    "#D1A740", "#D2A841", "#D3A942", "#D4AA43", "#D5AB44", "#D6AC45", "#D7AD46", "#D8AE47",
    "#D9AF49", "#DAB04A", "#DBB14C", "#DBB34D", "#DCB34F", "#DDB450", "#DDB552", "#DEB653",
    "#DEB855", "#DFB956", "#E0B958", "#E0BB59", "#E1BC5C", "#E2BD5D", "#E3BE5E", "#E3BF60",
    "#E4C062", "#E5C163", "#E5C265", "#E6C366", "#E7C467", "#E7C669", "#E8C66B", "#E9C76C",
    "#E9C86E", "#EAC96F", "#EACA71", "#EACB73", "#EBCC75", "#EBCD77", "#EBCE79", "#ECCF7B",
    "#ECD07D", "#EDD07F", "#EDD182", "#EED283", "#EED385", "#EED487", "#EFD589", "#EFD68B",
    "#F0D78E", "#F0D891", "#F1D993", "#F1DA95", "#F2DB96", "#F2DC98", "#F2DD9B", "#F3DE9C",
    "#F3DF9E", "#F4DFA0", "#F4E0A2", "#F4E2A5", "#F5E2A7", "#F5E3A9", "#F6E4AA", "#F6E5AC"
  ]
},

{
  originalName: "Rose 264",
  iconHTML: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);" aria-hidden="true" fill="none" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15c-4 0-7-3-7-6 3-1 5 0 7 2 2-2 4-3 7-2 0 3-3 6-7 6Z" stroke="#EE6094"/><path d="M8 9c0-3 2-5 4-6 2 1 4 3 4 6M10 8l2 3 2-3" stroke="#B7ADF0"/><path d="M12 15v6m0-3c3 0 5-2 5-3-3 0-5 1-5 3Z" stroke="#42C9CC"/></svg>',
  isArchived: true,
  // Even perceptual steps through night violet, roses, blush, lilac and turquoise.
  colors: [
    "#090612", "#0B0715", "#0C0818", "#0E091C", "#100A1F", "#120B22", "#140C25", "#150D29",
    "#170E2C", "#190F30", "#1B1033", "#1D1137", "#1F123A", "#22133D", "#241440", "#261644",
    "#281747", "#2B184A", "#2D194E", "#2F1B51", "#321C54", "#341D58", "#361F5B", "#39205F",
    "#3C2162", "#3E2265", "#412368", "#44256B", "#47266F", "#4A2772", "#4D2875", "#502978",
    "#532B7C", "#552C7F", "#582D82", "#5B2E86", "#5E3089", "#61318C", "#65328F", "#683491",
    "#6C3593", "#6F3796", "#733898", "#763A9A", "#7A3B9C", "#7D3D9F", "#813EA1", "#8540A3",
    "#8841A5", "#8C43A8", "#8F44AA", "#9346AC", "#9747AF", "#9B49B0", "#9E4AAF", "#A24BAF",
    "#A64CAE", "#AA4DAD", "#AE4FAD", "#B250AC", "#B651AB", "#BB52AB", "#BF53AA", "#C353A9",
    "#C754A9", "#CB55A8", "#CE57A6", "#D258A4", "#D559A2", "#D95AA0", "#DD5B9E", "#E05C9C",
    "#E45D9A", "#E85E98", "#EB5F96", "#EE5F93", "#EF5C8D", "#F05887", "#F15582", "#F2517C",
    "#F34C76", "#F44871", "#F5436B", "#F34067", "#EF3E64", "#EC3B61", "#E8385E", "#E5365C",
    "#E23359", "#DE3056", "#DB2E53", "#D82B50", "#D4284E", "#D1254B", "#D0254A", "#D22B4E",
    "#D43052", "#D63456", "#D8395A", "#DA3D5E", "#DC4162", "#DE4565", "#E04969", "#E24C6D",
    "#E45071", "#E65475", "#E85779", "#EA5B7D", "#EC5E80", "#EE6284", "#EF6588", "#F06A8C",
    "#F06E90", "#F17293", "#F17597", "#F2799B", "#F27D9F", "#F381A3", "#F385A6", "#F388AA",
    "#F48CAE", "#F490B2", "#F493B6", "#F597BA", "#F59ABE", "#F59EC1", "#F5A1C5", "#F6A5C7",
    "#F6A9CA", "#F7ACCC", "#F7B0CE", "#F7B3D1", "#F8B7D3", "#F8BAD5", "#F9BED8", "#F9C2DA",
    "#F9C5DC", "#F9C9DE", "#FACCE1", "#FAD0E3", "#FAD3E5", "#F6D4E8", "#F1D4EB", "#EBD4EE",
    "#E6D3F1", "#E1D3F4", "#DDD1F5", "#DACEF5", "#D7CCF4", "#D4C9F4", "#D1C6F4", "#CEC3F3",
    "#CBC1F3", "#C8BEF3", "#C6BBF2", "#C3B8F2", "#C0B6F1", "#BDB3F1", "#BAB0F1", "#B7ADF0",
    "#B3ACEE", "#AEAAEC", "#A9A9EA", "#A4A8E8", "#9FA6E6", "#9AA5E4", "#95A3E2", "#90A2E0",
    "#8BA0DE", "#869FDC", "#829FDB", "#81A2DC", "#80A6DD", "#7FA9DE", "#7EACDE", "#7DAFDF",
    "#7CB2E0", "#7BB5E1", "#79B9E1", "#78BCE2", "#76BFE3", "#75C2E4", "#75C5E4", "#76C8E5",
    "#78CBE5", "#7ACEE6", "#7CD1E7", "#7DD4E7", "#7FD7E8", "#81DAE8", "#83DDE9", "#85E0E9",
    "#86E3EA", "#84E2E8", "#7FE0E6", "#79DEE3", "#74DCE1", "#6FD9DE", "#69D7DC", "#64D5D9",
    "#5ED3D6", "#58D0D4", "#51CED1", "#4BCCCF", "#43C9CC", "#40C7CA", "#3FC4C8", "#3DC1C6",
    "#3BBEC4", "#39BBC1", "#37B8BF", "#35B5BD", "#33B2BB", "#31AFB9", "#2FACB7", "#2DA9B4",
    "#2BA7B2", "#29A4B0", "#27A1AE", "#259EAC", "#239BAA", "#2198A7", "#1F96A5", "#1C93A3",
    "#1A90A1", "#188D9F", "#188A9D", "#19879B", "#1A849A", "#1B8298", "#1C7F96", "#1D7C95",
    "#1E7993", "#1F7691", "#1F7390", "#20708E", "#206D8C", "#216B8B", "#216889", "#226587",
    "#226285", "#225F84", "#225D82", "#235A80", "#23577F", "#23547D", "#23517B", "#234F7A",
    "#234C78", "#254975", "#274672", "#29446F", "#2A416C", "#2B3E6A", "#2C3C67", "#2D3964",
    "#2E3761", "#2E345E", "#2F315C", "#2F2F59", "#302C56", "#302953", "#302751", "#30244E"
  ]
},

{
  originalName: "rozita",
  iconHTML: `<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);" aria-hidden="true">
    <path d="M10 22c1.8-4.3 2.6-7.5 2.9-11.6" fill="none" stroke="#71B68E" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M11.5 18.6c-3.4.2-5.6-1.4-6.2-4.4 3.4.1 5.6 1.5 6.2 4.4Z" fill="#599E79"/>
    <path d="M12.2 16.5c.7-2.9 3.2-4.1 6.1-4-.9 2.8-3 4.1-6.1 4Z" fill="#8BC6A2"/>
    <path d="M13.2 12.2c-4.3 0-6.8-2.6-6.6-6 1.5.4 2.6.9 3.5 1.7a6 6 0 0 1 9.1-2.1c.1 3.7-2.1 6.4-6 6.4Z" fill="#D44F75"/>
    <path d="M8.1 6.7c-.5-2.9 1.8-4.9 4.5-4.9 2.4 0 4.4 1.3 4.9 3.3-2.5 0-4.4 1-5.5 2.7-1.3-.7-2.5-1-3.9-1.1Z" fill="#F19BB2"/>
    <path d="M10.8 4.9c1.1-.9 2.8-.9 3.7 0M9.2 8.1c2.8.1 4.3 1.4 4.5 3.9m-.9-2.6c.9-1.1 2.2-1.9 3.7-2.2" fill="none" stroke="#A52F59" stroke-width=".85" stroke-linecap="round"/>
  </svg>`,
  isArchived: false,
  // 252 pinks across fourteen vintage/modern rose families, with 12 gold accents.
  // Perceptually ordered from deep mulberry and old rose to luminous pink whites.
  colors: [
    "#260E23", "#310A2A", "#360B23", "#340B31", "#30132A", "#2F162D", "#3B0C29", "#3F0E34",
    "#43102B", "#3B1832", "#3C1A2C", "#430F3F", "#3D1B32", "#3B1E38", "#4C1034", "#49192F",
    "#491C28", "#4E1727", "#42222E", "#4D113F", "#40242E", "#461D3A", "#47212B", "#511533",
    "#54124E", "#4B2639", "#472743", "#522241", "#5E143F", "#5B144A", "#4D2840", "#4B2C37",
    "#4E2B36", "#601A3B", "#5E2031", "#592732", "#59263D", "#542C36", "#64165D", "#5D284A",
    "#54304E", "#6A1855", "#593246", "#573541", "#5A343F", "#71184A", "#6F2043", "#6F293B",
    "#5E364F", "#69313D", "#623740", "#692D52", "#75196C", "#6A344B", "#60395A", "#7A1C60",
    "#633D4B", "#67410E", "#663D48", "#7E254C", "#841C56", "#693E53", "#75335A", "#813346",
    "#70434C", "#7A3D47", "#891F6C", "#6E4266", "#871D7C", "#6F4654", "#70445F", "#8D2B55",
    "#734651", "#823862", "#7B4259", "#982062", "#784B61", "#992377", "#933D51", "#7C4F5F",
    "#7B4C72", "#7F4F57", "#99208C", "#9D305E", "#8F3E6B", "#804F5A", "#8B4852", "#82551C",
    "#82536F", "#AC246E", "#8D5068", "#AA2683", "#885869", "#AD3667", "#89586F", "#89557E",
    "#8D5963", "#AB249D", "#A5475C", "#8D5C63", "#9C4E78", "#9D545D", "#BA2A90", "#C1287B",
    "#956174", "#BD3C70", "#94627F", "#9A636C", "#975F8B", "#9F5F77", "#9C6A27", "#BE27AE",
    "#99657E", "#B75168", "#9C686F", "#AF6069", "#AA6388", "#A26B7E", "#D62C87", "#C7419C",
    "#A76D76", "#A56997", "#C94F7D", "#D12BBF", "#A77190", "#CA5C74", "#B16E87", "#AB757B",
    "#AA738D", "#AF7589", "#C16C75", "#EB3194", "#B57780", "#B177A3", "#B38434", "#D15DA9",
    "#B77899", "#D2668C", "#DD45CA", "#DD6680", "#BB8288", "#BA8195", "#BB819C", "#BA81A1",
    "#C47D97", "#BF848B", "#F649A0", "#D37981", "#BA87AE", "#E461D2", "#DA75B6", "#DB7C9C",
    "#C48FA1", "#F1718C", "#C48EA9", "#CA8F95", "#C89297", "#FA65AC", "#C99A42", "#CC8FAC",
    "#E6858D", "#D78CA7", "#CE91B2", "#C496B9", "#EA7AD9", "#FA8098", "#D49BA0", "#CD9EAD",
    "#E28DC3", "#E391AD", "#D09FA3", "#FD7CB8", "#D69CB7", "#EF9399", "#D1A3BA", "#D6AD58",
    "#CEA6C4", "#FC90A4", "#DBA7AB", "#EA9CB8", "#F091E0", "#E2A1C4", "#D6ACB9", "#DCA8C0",
    "#D8ADB0", "#F3A0A4", "#FF92C4", "#EAA7BD", "#EAA4D0", "#FEA0B0", "#E1B2B6", "#F3A9C3",
    "#D8B6D0", "#E0BE72", "#EBADCE", "#E2B4C9", "#F6AEB0", "#DDB9CC", "#F4A7E8", "#DFBBBD",
    "#DFBAC6", "#FFA7CF", "#FFAFBC", "#F5B4CA", "#EEB7D4", "#E7BEC1", "#F0BCCE", "#E8C0D2",
    "#F8BBBC", "#F1BBDD", "#E8CB8A", "#E1C6DB", "#F7BED1", "#F2C1DA", "#E7C9CA", "#FFBEC9",
    "#FFBBDC", "#E8C9D2", "#F9BCEF", "#EDCACC", "#FBC8C8", "#EECCDC", "#E9CFDD", "#F9C9D9",
    "#F4CBE0", "#EFD7A3", "#FFCDD5", "#F6D1DF", "#F3D5D7", "#EBD7E6", "#EFD8D7", "#F7D2EB",
    "#FFCFE8", "#FBD3E0", "#F7D4E6", "#F1D8DF", "#FCD6D4", "#FCD1F5", "#F4D8E5", "#F5E2B8",
    "#FFDCE2", "#FADEED", "#FDDEE8", "#F9E1E3", "#F6E6E4", "#FEE3E1", "#F5E5EF", "#FAE5EE",
    "#F4E7F2", "#FAEACB", "#FFE3F4", "#FAE7EC", "#FBE6F0", "#FEE8EF", "#FDE8F3", "#FFE6FC",
    "#FCE9F8", "#FFEBEF", "#FFEDEE", "#FFF0ED", "#FFF3DB", "#FFF1F8", "#FFF2F9", "#FFF3F7"
  ]
},
  {
    originalName: "Eternal Gems",
    iconHTML: `<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);" aria-hidden="true">
      <path d="m3 9 4-5h10l4 5-9 12Z" fill="#1E406C" stroke="#9BDADC" stroke-width=".8" stroke-linejoin="round"/>
      <path d="M7 4h10l-5 5Z" fill="#E7F5FA"/>
      <path d="m3 9 4-5 5 5Z" fill="#D4AF7A"/>
      <path d="m12 9 5-5 4 5Z" fill="#56CFE1"/>
      <path d="m3 9 9 12-4-12Z" fill="#5A3E85"/>
      <path d="m16 9-4 12 9-12Z" fill="#23845D"/>
      <path d="m8 9 4 12 4-12Z" fill="#B393E3"/>
    </svg>`,
    // All 64 Gems colors, with extra shades and highlights in the same five families.
    colors: [
      // Obsidian and diamond
      "#060608", "#0A0A0C", "#0F0F0F", "#111318", "#141721", "#181A1F", "#1C1C1C", "#1F1F1F",
      "#232323", "#262626", "#2A2A2A", "#2D2D2D", "#313131", "#31343B", "#303744", "#34383F",
      "#383838", "#3F3F3F", "#464646", "#4D4D4D", "#545454", "#5B5B5B", "#626262", "#636970",
      "#646D76", "#64707D", "#6A7076", "#707070", "#777777", "#7E7E7E", "#858585", "#8C8C8C",
      "#939393", "#9A9A9A", "#A1A1A1", "#A8A8A8", "#A2AAB6", "#ACB0B6", "#B6B6B6", "#BDBDBD",
      "#C4C4C4", "#CBCBCB", "#D2D2D2", "#D9D9D9", "#E0E0E0", "#DBE1EA", "#E7E6E6", "#EEEDED",
      "#F1F2F4", "#F3F7FC", "#F9F9F9", "#FFFDFB",
      // Amber and citrine
      "#32150D", "#3B190F", "#441E10", "#4D2212", "#572713", "#5C2B14", "#612E16", "#663217",
      "#6B3519", "#70381A", "#753C1C", "#7A401D", "#80441F", "#894D22", "#925524", "#965A25",
      "#9B5E27", "#9F6328", "#A46729", "#A77136", "#AA7A41", "#AD844C", "#B08D57", "#B78B4B",
      "#C38731", "#BE8E4B", "#B99560", "#C29D69", "#CBA671", "#D4AF7A", "#DCAE66", "#E4AD4D",
      "#E5B25F", "#E5B76F", "#E6BC7D", "#E6C18B", "#EFCA93", "#F1CB86", "#F5CC71", "#F6D087",
      "#F8D39C", "#FCDEA4", "#FDE4A9", "#FFEAAD", "#FFEFC3", "#FFF4D9",
      // Jade and emerald
      "#081D15", "#0A231A", "#0D2A1F", "#0F3124", "#12382A", "#1A3E2C", "#21452F", "#284B31",
      "#2F5233", "#28593C", "#255D40", "#1E6145", "#2E624B", "#3A6351", "#41694E", "#476F4A",
      "#4B7446", "#4F7942", "#3E7F50", "#23845D", "#36865E", "#46885F", "#538A60", "#5E8C61",
      "#619065", "#659468", "#68996C", "#6C9D70", "#38A675", "#57A273", "#4DA877", "#5EAA7A",
      "#6DAC7C", "#7BAE7F", "#7EB384", "#82B889", "#86BD8E", "#8AC293", "#7EC694", "#70C995",
      "#7BCC99", "#85D09D", "#8FD3A2", "#99D6A6", "#A2DAAB", "#ABDFB0", "#B3E3B6", "#BCE8BB",
      "#C7ECC3", "#D2F1CB", "#DDF5D4", "#E8F9DC",
      // Sapphire and aquamarine
      "#081533", "#091839", "#0B1B3E", "#0C1E44", "#0E214A", "#0F2450", "#112856", "#122B5C",
      "#142E62", "#153168", "#17356F", "#183975", "#1A3C7C", "#1B4082", "#1D4489", "#204B96",
      "#1D5091", "#19558C", "#165A87", "#135E82", "#166291", "#176399", "#1965A1", "#1D68B0",
      "#216BC0", "#1F6FB7", "#1D73AD", "#1C77A5", "#1C7A9B", "#1F82A2", "#228AAA", "#2491B1",
      "#2799B9", "#3196C7", "#3994D3", "#3799D0", "#359DCC", "#33A2C9", "#31A6C5", "#36ACCA",
      "#3AB3D0", "#42B7D4", "#49BCD8", "#48C1D9", "#4FC8DD", "#56CFE1", "#5DD7E0", "#64DFDF",
      "#6BE7DE", "#72EFDD", "#86EEE6", "#98ECEE", "#A5EFF0", "#B2F2F2", "#BFF4F4", "#CBF7F6",
      "#DBFAFA", "#EBFCFF",
      // Amethyst
      "#160C28", "#1C0F33", "#23113E", "#291449", "#301655", "#36185E", "#3C1B67", "#421D70",
      "#482079", "#4C287C", "#51307F", "#563782", "#5A3E85", "#613D94", "#653C9C", "#693BA4",
      "#6A41A1", "#6A469D", "#6C4F96", "#70539A", "#75589F", "#795CA3", "#8359B2", "#8655B8",
      "#7E60A7", "#8951BE", "#815DAD", "#8B5ABD", "#8E63BB", "#906BBA", "#9273B8", "#9778BC",
      "#9C7DC1", "#A279C8", "#A975D0", "#A87ECC", "#A687C9", "#AD88CF", "#B588D5", "#BC89DB",
      "#C489E2", "#BF92DE", "#BA9BDA", "#BFA0DE", "#C5A6E3", "#CAABE7", "#D0B0EB", "#D5B5EF",
      "#DBBBF4", "#E0C0F8", "#E6C6FC", "#EBD1FE", "#F0DBFF", "#F6DFFF", "#F9E9FF", "#FBF2FF",
    ]
  },
  {
    originalName: "Jasmine Nebula 264",
    isArchived: true,
    iconHTML: `<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);" aria-hidden="true">
      <path d="M3.5 15.2c.4-3.7 4.2-7.7 9-9.6 3.8-1.5 7.2-1.2 8 .7.8 2-1.7 4.9-5.6 6.9" fill="none" stroke="#8A60BA" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M20.5 9.4c-.8 3.6-4.5 7.3-9.3 9.3-3.4 1.4-6.8 1.3-7.6-.6-.8-1.9 1.6-4.8 5.3-6.7" fill="none" stroke="#B58DCC" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M12 8.1q.3 3.6 3.9 3.9-3.6.3-3.9 3.9-.3-3.6-3.9-3.9 3.6-.3 3.9-3.9Z" fill="#F4D089"/>
    </svg>`,
    colors: [
      // Deep violet and amethyst
      "#150821", "#190826", "#1D082C", "#210831", "#250836", "#280A3C", "#2C0C41", "#2F0E46",
      "#33104C", "#371252", "#3B0066", "#3A1358", "#3E155F", "#420075", "#421665", "#45196B",
      "#4B0082", "#491B71", "#510B89", "#4D1E77", "#50207D", "#542384", "#5A189A", "#572789",
      "#60218A", "#5B2B8F", "#682A7A", "#692488", "#6A1E97", "#721E90", "#5E2F94", "#7B1E8A",
      "#61339A", "#772B8E", "#65389E", "#743993", "#683DA1", "#7A3C91", "#6C42A4", "#804090",
      "#824381", "#7046A7", "#854772", "#88477D", "#734BAB", "#8C4888", "#7750AE", "#8D508A",
      "#7B54B1", "#8F588C", "#8058B4", "#935C8A", "#855CB7", "#995D96", "#986089", "#9B5AA3",
      "#8A60BA", "#8E65BD", "#9369C0", "#986DC3", "#9D71C5", "#A176C6", "#A57AC8", "#A97FC9",
      "#AD84CA", "#B188CB", "#B58DCC",
      // Lilac and dusty rose
      "#583457", "#5B365A", "#5F385C", "#623A5F", "#663C61", "#693F64", "#6C4166", "#704369",
      "#73456A", "#76486C", "#7A4B6E", "#7D4D6F", "#805071", "#845272", "#875574", "#8B5777",
      "#8F597A", "#935B7C", "#975C7F", "#9B5E82", "#9E5E86", "#9F6085", "#A0636A", "#A36288",
      "#A6658B", "#9E6F80", "#A9688E", "#A46D9B", "#AC6B91", "#AE6E94", "#AB6BB7", "#AA709E",
      "#A97585", "#B17197", "#A8769C", "#AB7A8F", "#B3759A", "#AE7E82", "#B37E72", "#B6789D",
      "#B97F62", "#B87BA0", "#BA7EA3", "#BC82A5", "#B885B1", "#BE85A8", "#B39178", "#B59095",
      "#C089AB", "#BD9189", "#C28CAE", "#C4927E", "#C490B0", "#C693B3", "#C69A7B", "#C897B6",
      "#CA9ABA", "#CC9EBD", "#CEA1C0", "#D0A5C3", "#D2A8C6", "#D4ACC9", "#D6AFCC", "#D9B3CE",
      "#DBB6D1", "#DDBAD3", "#DFBDD6", "#E1C1D8", "#E4C4DA", "#E5C8DD", "#E7CCDF", "#E9CFE1",
      "#EBD3E3", "#EDD7E6", "#EEDAE8", "#F0DEEA",
      // Amber, champagne and ivory
      "#593721", "#5C3922", "#5F3B24", "#623E25", "#654027", "#684228", "#6B442A", "#6E472B",
      "#71492D", "#744B2E", "#774E30", "#7A5032", "#7D5234", "#815536", "#845737", "#875939",
      "#8A5C3B", "#8D5E3D", "#90613F", "#936341", "#976643", "#9A6844", "#9D6B45", "#A06D45",
      "#A37046", "#A67247", "#AA7548", "#AD7749", "#B07A4A", "#B37C4B", "#B67F4B", "#BA824C",
      "#BC854D", "#BF874D", "#C28A4E", "#C58D4E", "#C7904F", "#CA9350", "#CD9650", "#D09951",
      "#CC9A6A", "#D29B5A", "#D29C52", "#C59EAA", "#D59F54", "#D7A257", "#C2AA8E", "#D9A55A",
      "#C9AD70", "#DBA95C", "#D3AD73", "#DDAC5F", "#DEAE77", "#DFAF62", "#E1B365", "#D2B7A3",
      "#E1B674", "#E4B667", "#E6B96A", "#D0C187", "#E8BC6F", "#E3BF68", "#EAC073", "#ECC377",
      "#EEC67B", "#F0C97F", "#E0CF9C", "#F2CD83", "#F4D089", "#E5D680", "#F5D38F", "#F6D695",
      "#F7D99B", "#EBE08A", "#F8DCA1", "#F9DFA7", "#F0E595", "#F9E1AF", "#F9E3B6", "#F2E9A3",
      "#F9E5BE", "#F9E7C5", "#F4ECB1", "#F9E9CD", "#FAECD3", "#F6EFC0", "#FBEFD8", "#F8F3CE",
      "#FCF2DD", "#FAF6DC", "#FEF5E3", "#FFF8E8", "#FDF9EB",
      // Burgundy accents
      "#401829", "#4C1B2E", "#581F34", "#64223A", "#70263E", "#7D2B42", "#892F46", "#94374D",
      "#9E4054", "#A9485B", "#B25263", "#BA5D6B", "#C26774", "#CA727C", "#D17C85", "#D9878E",
      // Smoky turquoise accents
      "#15353C", "#1C434B", "#23515A", "#2A6069", "#307078", "#388086", "#478F93", "#559FA0",
      "#67AFAC", "#7DBEB8", "#93CDC4", "#A8DCD0",
    ]
  },
  {
    originalName: "Jasmine Eclipse 264",
    iconHTML: `<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);" aria-hidden="true">
      <circle cx="12" cy="12" r="8.7" fill="#1E163C" stroke="#6B50A5" stroke-width="1.15"/>
      <path d="M15.5 4a8.7 8.7 0 1 1-10.6 13.1C11.5 19.5 18.6 12.4 15.5 4Z" fill="#ECC065"/>
      <path d="M17.2 7.1c2.7 3.9 2 8.5-1.5 11.5" fill="none" stroke="#FFF8DC" stroke-width=".85" stroke-linecap="round" opacity=".7"/>
    </svg>`,
    colors: [
      // Ink violet and indigo
      "#090615", "#0A0718", "#0C081A", "#0D0A1D", "#0F0B20", "#110D22", "#120E25", "#140F28",
      "#16102C", "#17112F", "#191232", "#1B1335", "#1C1539", "#1E163C", "#20173F", "#221843",
      "#241946", "#251A4A", "#271C4D", "#291D51", "#2B1E54", "#2C1F58", "#2E205C", "#30225F",
      "#322362", "#342566", "#372669", "#39276C", "#3B2970", "#3D2A73", "#3F2C77", "#412D7A",
      "#442F7D", "#463180", "#483383", "#4B3585", "#4D3788", "#4F388B", "#523A8E", "#543C91",
      "#573E94", "#594097", "#5C4299", "#5E459B", "#61479D", "#63499F", "#664BA1", "#694EA3",
      "#6B50A5", "#6E52A7", "#7154A9", "#7357AB", "#7659AD",
      // Shadow plum and amethyst
      "#100817", "#13081A", "#15091E", "#180921", "#1B0925", "#1E0928", "#21092C", "#240A2F",
      "#270B33", "#2A0C36", "#2D0C39", "#300D3D", "#330E41", "#360F44", "#390F47", "#3C104B",
      "#40114E", "#431252", "#461255", "#4A1359", "#4D145C", "#501560", "#541763", "#571867",
      "#5A196A", "#5E1A6E", "#611C71", "#651E75", "#682078", "#6B227B", "#6F247F", "#722682",
      "#762886", "#782B89", "#7B2F8C", "#7E328F", "#803592", "#833995", "#853C98", "#883F9B",
      "#8B429E", "#8D46A1", "#8F4AA2", "#914EA4", "#9351A6", "#9555A7", "#9859A9", "#9A5CAA",
      "#9C60AC", "#9E63AD", "#A067AF",
      // Violet haze
      "#513651", "#553954", "#583C58", "#5C405C", "#60435F", "#634663", "#674966", "#6B4D6A",
      "#6E506E", "#725371", "#765676", "#7A587B", "#7F5B80", "#835E85", "#87608A", "#8B638F",
      "#8F6694", "#936999", "#976D9D", "#9C70A2", "#A073A6", "#A476AB", "#A87AAF", "#AB7EB3",
      "#AF82B7", "#B286BB", "#B68ABF", "#BA8EC4", "#BD92C6", "#C096C9", "#C39ACC", "#C79FCE",
      "#CAA3D1", "#CDA7D4", "#D1ACD6", "#D4B0D9", "#D7B5DC", "#DAB9DE", "#DDBEE1", "#E0C2E4",
      "#E3C6E6", "#E6CBE9",
      // Burnished bronze and gold
      "#342018", "#382218", "#3C2419", "#402619", "#45281A", "#492A1A", "#4D2C1B", "#512F1C",
      "#54311E", "#58341F", "#5C3620", "#603922", "#643C23", "#683E24", "#6C4125", "#704425",
      "#744625", "#784925", "#7C4C26", "#804F26", "#845126", "#885426", "#8B5827", "#8F5B28",
      "#925E29", "#966129", "#9A642A", "#9D682B", "#A16B2C", "#A56E2C", "#A9722D", "#AC752E",
      "#B0782F", "#B47C30", "#B77F31", "#BB8332", "#BF8633", "#C28934", "#C68D36", "#C99138",
      "#CC953A", "#CF993C", "#D39C3E", "#D6A040", "#D9A443", "#DCA845", "#DFAC49", "#E2B04F",
      "#E4B454", "#E7B85A", "#E9BC60", "#ECC065",
      // Gold rim and ivory
      "#9C6425", "#A06828", "#A36D2B", "#A7712E", "#AB7631", "#AF7A34", "#B27E37", "#B6833A",
      "#BA873E", "#BE8C40", "#C29043", "#C69546", "#CA9948", "#CE9E4B", "#D2A24D", "#D7A650",
      "#DAAB55", "#DEB05A", "#E2B45F", "#E5B964", "#E9BE6A", "#ECC270", "#EFC778", "#F1CC80",
      "#F4D188", "#F6D690", "#F9DA99", "#FBDFA2", "#FDE3AA", "#FFE7B3", "#FFECBE", "#FFF0C8",
      "#FFF4D2", "#FFF8DC",
      // Garnet accents
      "#240C19", "#2D0F1D", "#371121", "#401326", "#4A1629", "#54192D", "#5E1C31", "#691E35",
      "#742138", "#7F233C", "#892740", "#932D42", "#9C3345", "#A63948", "#AF414D", "#B64A53",
      "#BE5358", "#C65B5E", "#CC6565", "#D36E6B", "#D97872", "#DF8179",
      // Cool turquoise accents
      "#102D33", "#143B45", "#184956", "#1F5867", "#266777", "#327785", "#3D8793", "#4D97A0",
      "#5FA7AC", "#70B7B9",
    ]
  },
  {
    originalName: "Lichen Signal",
    iconHTML: `<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);" aria-hidden="true">
      <path d="m4.2 14.8 3.9-7.9q.3-.6 1-.8l6.1-1.6q.9-.2 1.4.5l4.3 6.2q.5.7.3 1.5l-1.8 4.7q-.3.7-1.1.8l-8.9 1.1q-.8.1-1.4-.4l-3.4-2.7q-.7-.6-.4-1.4Z" fill="#333C46" stroke="#657279" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="m8.2 16.6 2.8-2.1 3.8.9 4.7-2.5" fill="none" stroke="#515E67" stroke-width=".85" stroke-linecap="round"/>
      <path d="M8.2 12.9c-.8-.7.1-2.1 1.5-2.1 1.1 0 1.5.9 1 1.7-.5.8-1.7 1.1-2.5.4Z" fill="#778046"/>
      <path d="M11.4 9.7c-.3-1 1-2 2.5-1.8 1 .2 1.7 1 1.3 1.7-.5 1-3.5 1.2-3.8.1Z" fill="#D1EE69"/>
      <path d="M15.7 13.8c-.7-.7.2-2 1.4-2.1 1.1 0 1.6.8 1 1.5-.5.8-1.8 1.1-2.4.6Z" fill="#A7C444"/>
    </svg>`,
    colors: [
      // Basalt and blue graphite
      "#0D1117", "#10151C", "#131921", "#171D26", "#1A212B", "#1E2530", "#222A35", "#262E39",
      "#2A333D", "#2E3741", "#333C46", "#37414B", "#3C454F", "#404A54", "#444F59", "#49545D",
      "#4D5962", "#515E67", "#55636B", "#5B6870", "#606D75", "#657279", "#6B777E",
      // Weathered stone
      "#303134", "#3B3C3D", "#464846", "#505350", "#5C5F5C", "#686C66", "#747870", "#80857B",
      "#8D9286", "#9A9F91", "#A7AC9D", "#B4B9AA", "#C1C7B8",
      // Olive and lichen
      "#292F22", "#2F3724", "#353F26", "#3C4728", "#434E2C", "#4B5630", "#545F34", "#5C6739",
      "#656F3D", "#6E7742", "#778046", "#80894B", "#899151", "#939A56", "#9DA35C", "#A5AC65",
      "#AEB56F", "#B7BE79",
      // Yellow-green highlights
      "#718D2D", "#7E9A31", "#8CA836", "#9AB63C", "#A7C444", "#B5D34D", "#C2E158", "#D1EE69",
      "#E2F48C", "#EFF6AE",
    ]
  },
  {
    originalName: "Porcelain Signal",
    iconHTML: `<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);" aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="2.2" fill="#F5EDE1" stroke="#A8BDC6" stroke-width="1.15"/>
      <path d="M4.6 9.8c4.6 1.3 8.4.2 14.8-3.1v4.8c-6.1 2.7-10.4 3.7-14.8 2.5Z" fill="#B4C7CE"/>
      <path d="M5 11.3c4.8 1.2 8.4.1 14-2.4" fill="none" stroke="#496178" stroke-width="1.1" stroke-linecap="round"/>
      <rect x="14.5" y="14.7" width="3.45" height="3.45" rx=".4" fill="#B13D37"/>
      <path d="M15.5 16.5h1.45" fill="none" stroke="#F5EDE1" stroke-width=".65" stroke-linecap="round"/>
    </svg>`,
    colors: [
      // Slate and cool glaze
      "#202A39", "#263244", "#2D3B50", "#34445A", "#3B4E64", "#42576E", "#496178", "#516B82",
      "#59758C", "#647F93", "#6E899A", "#7994A3", "#849EAD", "#8FA8B6", "#9BB2BE", "#A8BDC6",
      "#B4C7CE",
      // Blue-white glaze
      "#8DADB9", "#92B1BD", "#98B5C1", "#9DBAC4", "#A3BEC8", "#A8C2CC", "#AEC7CF", "#B3CBD3",
      "#B9CFD6", "#BFD4D9", "#C5D7DC", "#CCDBE0", "#D3DFE3", "#D9E4E6", "#DFE8E9", "#E5ECEC",
      "#EBF1EF", "#F1F5F3",
      // Chalk and warm porcelain
      "#9D9083", "#A29588", "#A89A8D", "#AE9F92", "#B3A497", "#B8AA9D", "#BDAFA3", "#C2B5A9",
      "#C6BAAF", "#CBC0B5", "#D0C5BA", "#D5CBC0", "#DBD1C6", "#E0D6CB", "#E5DCD0", "#EAE2D6",
      "#EFE7DB", "#F5EDE1", "#FAF3E6", "#FFF9EB",
      // Red ink accents
      "#4E2023", "#65282A", "#7E2E2F", "#993231", "#B13D37", "#C64E40", "#D76450", "#E17A65",
      "#D99381",
    ]
  },
  {
    originalName: "Tidal Clay",
    iconHTML: `<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);" aria-hidden="true">
      <path d="M3 13.6c4.4-1.6 7.6.2 10.9 1.3 2.1.7 4.5.5 7.1-.7v4.1c-3 1.7-5.7 1.8-8.1 1-3.4-1.2-6.1-2.5-9.9-.8Z" fill="#A36251"/>
      <path d="M3 13.6c4.4-1.6 7.6.2 10.9 1.3 2.1.7 4.5.5 7.1-.7" fill="none" stroke="#F1DFC5" stroke-width="1.15" stroke-linecap="round"/>
      <path d="M3 9.5c4.3-1.6 7.2-.2 10.7 1.1 2.7 1 4.9.9 7.3-.4" fill="none" stroke="#76A29B" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M5.5 5.5c4.2-.8 6.6.6 9.5 1.5 1.4.4 2.5.4 3.5 0" fill="none" stroke="#718996" stroke-width="1.3" stroke-linecap="round"/>
    </svg>`,
    colors: [
      // Terracotta and smoked coral
      "#2B1A22", "#2D1B23", "#301C24", "#321E25", "#351F27", "#372028", "#3A2129", "#3C232A",
      "#3F242B", "#42252C", "#44272E", "#46282F", "#482A31", "#4B2B32", "#4D2D34", "#4F2F36",
      "#523037", "#543239", "#57333A", "#59353B", "#5C363B", "#5E383C", "#61393C", "#643A3D",
      "#673C3D", "#693D3E", "#6C3F3E", "#6F403F", "#714240", "#744441", "#764542", "#794743",
      "#7B4944", "#7E4B45", "#804D46", "#824E47", "#855048", "#875249", "#8A544A", "#8D554B",
      "#90574C", "#92584D", "#955A4D", "#985C4E", "#9B5D4F", "#9E5F50", "#A16150", "#A36251",
      "#A66453", "#A86654", "#AB6856", "#AD6A57", "#B06C59", "#B26E5A", "#B5705C", "#B7725D",
      "#B97460", "#BB7762", "#BD7964", "#BF7B67", "#C17E69", "#C3806C", "#C5826E", "#C78571",
      "#C88773", "#CA8A76", "#CC8C78", "#CE8F7A", "#CF917D", "#D1947F", "#D39681", "#D49984",
      "#D69B86", "#D79E89", "#D9A08B", "#DBA28E", "#DDA590", "#DEA793", "#E0AA96", "#E2AC98",
      "#E4AF9B", "#E5B19E", "#E7B4A0", "#E9B6A3",
      // Blue slate and sea mist
      "#111F2D", "#132130", "#152434", "#172637", "#18283A", "#1A2B3E", "#1C2D41", "#1E2F44",
      "#203247", "#22344A", "#24374D", "#263A50", "#273C53", "#293F57", "#2B425A", "#2D455C",
      "#30475F", "#324A61", "#344D63", "#375066", "#395368", "#3C556B", "#3E586D", "#415B70",
      "#445E72", "#476075", "#4A6378", "#4D667A", "#50697D", "#536C80", "#566F82", "#587184",
      "#5B7486", "#5E7789", "#617A8B", "#647D8D", "#67808F", "#6A8391", "#6E8694", "#718996",
      "#758C98", "#798E9A", "#7C919C", "#80949E", "#8497A0", "#879AA2", "#8B9DA4", "#8FA0A7",
      "#92A3A9", "#96A6AC", "#99A9AE", "#9CABB1", "#A0AEB4", "#A3B1B6", "#A7B5B9", "#AAB8BC",
      "#AEBBBE", "#B1BEC1", "#B5C1C3", "#B8C4C6", "#BCC7C8", "#BFCACB", "#C3CDCD", "#C6D0CF",
      "#C9D3D2", "#CDD7D4", "#D0DAD7", "#D4DDD9",
      // Saltwater green
      "#193538", "#1B383A", "#1C3B3D", "#1E3E3F", "#204142", "#214444", "#234647", "#25494A",
      "#274C4C", "#284F4F", "#2A5252", "#2C5555", "#2E5858", "#305C5B", "#325F5E", "#346261",
      "#376564", "#396867", "#3B6B6A", "#3E6E6D", "#407170", "#427473", "#457776", "#497A78",
      "#4C7D7B", "#4F807E", "#528380", "#558783", "#598A86", "#5C8D88", "#60908B", "#63938E",
      "#679690", "#6B9993", "#6E9C96", "#729F98", "#76A29B", "#7AA59D", "#7EA89F", "#83ABA2",
      "#87AEA4", "#8CB1A6", "#90B4A8", "#94B7AB", "#99BAAE", "#9EBCB0", "#A3BFB3", "#A7C2B6",
      "#ACC5B9", "#B1C7BB", "#B6CABE", "#BACDC1", "#BFD0C3", "#C3D3C5", "#C8D6C8", "#CCD9CA",
      "#D1DCCD", "#D5DFCF",
      // Dry clay and sand
      "#50443E", "#534740", "#564A43", "#594C45", "#5D4F47", "#605249", "#63554C", "#66584E",
      "#6A5A50", "#6D5D53", "#706056", "#736358", "#77665B", "#7A695E", "#7D6C60", "#816F63",
      "#847266", "#877568", "#8B786A", "#8F7B6C", "#927E6F", "#968171", "#998473", "#9D8775",
      "#A18A77", "#A58D79", "#A9907B", "#AD937D", "#B1967F", "#B59981", "#B99B83", "#BC9F86",
      "#BFA289", "#C2A68C", "#C5A990", "#C8AD93", "#CAB096", "#CDB49A", "#D0B79D", "#D3BBA1",
      "#D6BEA4", "#D9C2A8", "#DCC5AB", "#DFC9AF", "#E2CDB3", "#E5D0B6", "#E8D4BA", "#EBD7BD",
      "#EEDBC1", "#F1DFC5", "#F3E2C9", "#F6E6CE", "#F8E9D3", "#FBEDD8",
    ]
  },
  {
    originalName: "Winter of Japan",
    iconHTML: `<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);" aria-hidden="true">
      <path d="M6.6 7.1h2.3L7.8 20H5.3zm8.5 0h2.3L18.7 20h-2.5zM4.1 10.2h15.8v2H4.1zM11.1 7.5h1.8v3h-1.8z" fill="#C0564E"/>
      <path d="M2.2 4.5Q12 7 21.8 4.5l-.7 2.7Q12 9.5 2.9 7.2Z" fill="#A73C3D"/>
      <path d="M2.2 4.5Q12 7 21.8 4.5" fill="none" stroke="#F4F8F6" stroke-width="1.7" stroke-linecap="round"/>
    </svg>`,
    colors: [
      // Sumi ink, ash and fresh snow
      "#101117", "#14151B", "#17191F", "#1B1D23", "#1F2128", "#23252C", "#262A30", "#2A2E35",
      "#2E3239", "#33373E", "#373B42", "#3B4047", "#3F454C", "#444950", "#484E55", "#4D535A",
      "#51585F", "#565D64", "#5A6269", "#5F676E", "#646C72", "#697177", "#6D767C", "#737B80",
      "#788085", "#7D858A", "#828A8E", "#879093", "#8C9598", "#929A9D", "#97A0A2", "#9CA5A6",
      "#A2AAAB", "#A7B0B1", "#ADB5B6", "#B2BBBB", "#B8C0C0", "#BDC6C6", "#C3CBCB", "#C9D1D0",
      "#CED6D6", "#D4DCDB", "#DAE2E0", "#E1E7E6", "#E7ECEB", "#EEF2F0", "#F4F7F6", "#FBFDFB",
      // Aizome indigo and snowy sky
      "#141E3D", "#152141", "#172345", "#182648", "#1A284C", "#1B2B50", "#1D2E54", "#1E3058",
      "#20335C", "#213660", "#233864", "#243B68", "#263E6B", "#28416F", "#294472", "#2B4776",
      "#2D4A79", "#2F4E7D", "#305181", "#325484", "#345788", "#365A8A", "#395D8D", "#3B6190",
      "#3D6492", "#406795", "#426B97", "#456E9A", "#47719D", "#4A759F", "#4C78A2", "#4F7BA4",
      "#517FA7", "#5482AA", "#5786AC", "#5A89AE", "#5E8CB1", "#628FB3", "#6593B5", "#6996B8",
      "#6D99BA", "#709CBC", "#74A0BE", "#78A3C1", "#7BA6C3", "#7FAAC5", "#83ADC7", "#87B0CA",
      "#8AB4CC", "#8FB7CE", "#93BAD1", "#98BDD3", "#9CC0D5", "#A1C3D7", "#A5C6DA", "#AACADC",
      "#AECDDE", "#B3D0E0", "#B7D3E3", "#BCD6E5", "#C0D9E7", "#C5DDE9", "#C9E0EC", "#CEE3EE",
      // Pine needles and hoarfrost
      "#132920", "#152C22", "#172F24", "#193226", "#1B3628", "#1D392A", "#1F3C2D", "#213F2F",
      "#234331", "#254633", "#284935", "#2B4C38", "#2E503B", "#31533D", "#345640", "#375942",
      "#3A5D45", "#3D6048", "#40634A", "#44674E", "#476A51", "#4A6D54", "#4D7157", "#51745B",
      "#54785E", "#577B61", "#5B7F65", "#5E8268", "#62856B", "#66896E", "#6B8C71", "#6F8F74",
      "#739277", "#78967A", "#7C997D", "#809C80", "#85A083", "#89A386", "#8EA688", "#92AA8C",
      "#96AD90", "#9BB094", "#9FB497", "#A4B79B", "#A8BA9F", "#ACBEA3", "#B1C1A7", "#B5C4AB",
      "#BAC8AF", "#BECBB3", "#C3CFB7", "#C7D2BB",
      // Hinoki wood, tatami and washi
      "#30231F", "#342621", "#382A23", "#3D2D26", "#413028", "#45342A", "#49372C", "#4E3B2F",
      "#523E31", "#574233", "#5C4635", "#604937", "#654D39", "#6A503B", "#6F543D", "#74583E",
      "#795B40", "#7E5F42", "#836344", "#886646", "#8D6A48", "#916F4B", "#95734E", "#997751",
      "#9D7C54", "#A18058", "#A5855B", "#A98A5E", "#AD8E61", "#B19365", "#B69768", "#BA9C6C",
      "#BEA171", "#C2A576", "#C6AA7B", "#CAAE80", "#CEB386", "#D2B88B", "#D6BC90", "#DAC195",
      "#DEC69B", "#E1CBA2", "#E4D0A9", "#E7D4B1", "#EAD9B8", "#EDDEBF", "#F0E3C6", "#F3E8CD",
      // Nanten berries and red lacquer
      "#421D29", "#491E2A", "#501F2C", "#58202D", "#5F212E", "#66222F", "#6D2531", "#742733",
      "#7B2934", "#822C36", "#892E37", "#903139", "#97343B", "#9E383D", "#A53B40", "#AC3E42",
      "#B14446", "#B54B4A", "#BA514F", "#BE5754", "#C25D59", "#C7645D", "#CA6A62", "#CD7167",
      "#D0776B", "#D37E70", "#D68474", "#D98B79", "#DC917E", "#DF9882", "#E19E87", "#E4A58C",
      // Winter plum and pale dawn
      "#3D3146", "#46384E", "#4F3F56", "#58465E", "#624D67", "#6C556E", "#765D75", "#80647B",
      "#8A6C82", "#947489", "#9E7D90", "#A78697", "#B08F9F", "#BA98A6", "#C3A1AE", "#CBABB7",
      "#D3B5BF", "#DABFC8", "#E2CAD1", "#EAD4DA",
    ]
  },
  {
    originalName: "Childhood in Gothenburg",
    emoji: '🚋',
    colors: [
      // Harbor water and blue trams
      "#101924", "#111C29", "#121F2E", "#132232", "#142537", "#15273C", "#162A41", "#172D45",
      "#18304A", "#19334F", "#1A3754", "#1B3A59", "#1C3E5E", "#1D4163", "#1E4568", "#1E496C",
      "#1F4C71", "#205076", "#21537B", "#225780", "#225A83", "#225C86", "#235F89", "#23618C",
      "#23648F", "#236692", "#246994", "#246B97", "#246E9A", "#24709D", "#2573A0", "#2575A3",
      "#2578A6", "#2A7CA9", "#2F81AC", "#3385AF", "#388AB2", "#3D8EB5", "#4292B8", "#4697BB",
      "#4B9BBE", "#509FC1", "#55A4C4", "#59A8C7", "#5EADCA", "#63B1CD", "#6CB6D0", "#74BBD3",
      "#7DBFD5", "#85C4D8", "#8EC9DB", "#97CEDE", "#9FD3E1", "#A8D7E3", "#B0DCE6", "#B9E1E9",
      // School chalk and Nordic daylight
      "#535963", "#585E69", "#5E646E", "#636A74", "#686F7A", "#6D747F", "#727A85", "#78808A",
      "#7D8590", "#828A95", "#868F99", "#8B949E", "#8F99A3", "#949EA8", "#99A4AC", "#9DA9B1",
      "#A2AEB6", "#A6B3BA", "#ABB8BF", "#AFBCC2", "#B4C0C6", "#B8C4C9", "#BCC8CD", "#C0CCD0",
      "#C5CFD3", "#C9D3D7", "#CDD7DA", "#D2DBDE", "#D6DFE1", "#DAE2E3", "#DDE5E5", "#E1E8E7",
      "#E4EBE9", "#E8EDEC", "#EBF0EE", "#EFF3F0", "#F2F6F2", "#F6F9F4",
      // Slottsskogen grass and birch leaves
      "#202F27", "#233529", "#263A2C", "#29402E", "#2D4531", "#304B33", "#335036", "#365638",
      "#395A39", "#3D5D3A", "#40613B", "#43643C", "#47683C", "#4A6B3D", "#4D6F3E", "#51723F",
      "#547640", "#587A42", "#5C7E43", "#608245", "#648646", "#688948", "#6C8D49", "#70914B",
      "#74954C", "#78994E", "#7D9C52", "#81A056", "#86A359", "#8BA75D", "#8FAA61", "#94AE65",
      "#99B168", "#9DB56C", "#A2B870", "#A9BC75", "#B0C17A", "#B6C57F", "#BDC984", "#C4CE88",
      "#CBD28D", "#D1D692", "#D8DB97", "#DFDF9C",
      // Haga brick and painted timber
      "#3A2425", "#3F2828", "#452B2A", "#4A2E2D", "#503230", "#553633", "#5A3936", "#603C38",
      "#65403B", "#69413C", "#6C433D", "#70443E", "#73463F", "#774740", "#7A4940", "#7E4A41",
      "#814C42", "#854D43", "#884F44", "#8C5045", "#8F5146", "#925347", "#965448", "#995649",
      "#9C574A", "#9F594B", "#A25A4C", "#A55C4D", "#A95D4E", "#AC5F4F", "#AF6050", "#B26453",
      "#B46857", "#B76B5A", "#B96F5E", "#BC7361", "#BF7764", "#C17B68", "#C47E6B", "#C6826F",
      "#C98672", "#CC8B77", "#CF907D", "#D39682", "#D69B87", "#D9A08D", "#DCA592", "#E0AB97",
      "#E3B09D", "#E6B5A2",
      // Cinnamon buns and honeyed wood
      "#4B3124", "#533626", "#5A3A27", "#623F29", "#69432B", "#71482D", "#784C2E", "#805130",
      "#845532", "#895934", "#8D5D36", "#916138", "#96653A", "#9A693C", "#9E6D3E", "#A37140",
      "#A77542", "#AB7945", "#AE7E48", "#B2824B", "#B6864E", "#B98B50", "#BD8F53", "#C19356",
      "#C49859", "#C89C5C", "#CBA061", "#CEA466", "#D1A86B", "#D4AC70", "#D8B176", "#DBB57B",
      "#DEB980", "#E1BD85", "#E4C18A", "#E7C691", "#E9CA97", "#ECCF9E", "#EED4A4", "#F1D9AB",
      "#F3DDB1", "#F6E2B8",
      // Berry sweets and ice cream
      "#60384D", "#673A52", "#6E3C57", "#763E5C", "#7D4162", "#844367", "#8B456C", "#90476F",
      "#964A72", "#9B4C75", "#A04E77", "#A5507A", "#AB537D", "#B05580", "#B55C85", "#BB6389",
      "#C06A8E", "#C67092", "#CB7797", "#D17E9B", "#D685A0", "#D98BA5", "#DC91A9", "#DF97AE",
      "#E29DB2", "#E5A3B7", "#E8A9BB", "#EBAFC0", "#EDB6C6", "#EFBECB", "#F2C6D1", "#F4CDD7",
      "#F6D4DC", "#F8DCE2",
    ]
  },
  {
    originalName: "Forest Light",
    iconHTML: `<svg viewBox="0 0 24 24" style="width: var(--icon-size); height: var(--icon-size);" aria-hidden="true">
      <path d="M14.8 7.4 7.4 19.8h6.2l2.5-12.4Z" fill="#9DB147" opacity=".72"/>
      <path d="m7 4-3.6 5.5H5L2.5 14h1.8L2 18.5h4v2h2v-2h3.7L9.3 14H11L8.5 9.5h1.8Z" fill="#6DAC82"/>
      <path d="m18.6 9.6-3 4.4h1.3L14 18.8h3.6v1.7h1.9v-1.7H23L20.2 14h1.3Z" fill="#94B9A8"/>
      <path d="m14.5 10.1-2.8 6.8" fill="none" stroke="#CFD96F" stroke-width="1.2" stroke-linecap="round"/>
      <path d="M15.4 2.2c.5 2.7 1.3 3.5 4 4-2.7.5-3.5 1.3-4 4-.5-2.7-1.3-3.5-4-4 2.7-.5 3.5-1.3 4-4Z" fill="#EFF6C3"/>
    </svg>`,
    colors: [
      // Deep forest and evergreen needles
      "#071B11", "#081E13", "#092014", "#0A2316", "#0C2517", "#0D2819", "#0E2B1A", "#102E1C",
      "#11311E", "#123421", "#143824", "#153C27", "#163F2A", "#17432D", "#194730", "#1A4A33",
      "#1C4E35", "#1D5237", "#1F563A", "#21593C", "#225D3E", "#246141", "#276544", "#2A6947",
      "#2D6D4A", "#30714D", "#337650", "#377A54", "#3A7E57", "#3E835A", "#44885F", "#498D64",
      "#4F9268", "#54976D", "#5A9C71", "#5FA276", "#65A77B", "#6DAC82", "#75B189", "#7DB790",
      "#85BC97", "#8DC19E", "#95C7A5", "#9DCCAC",
      // Cool fern and shaded moss
      "#102821", "#122B24", "#142F26", "#163229", "#18352B", "#1A392E", "#1C3C31", "#1F3F34",
      "#214336", "#234638", "#24493B", "#264C3D", "#284F3F", "#2A5242", "#2C5544", "#305948",
      "#335E4C", "#376251", "#3B6756", "#3F6B5A", "#43705F", "#477564", "#4B7968", "#507E6C",
      "#548270", "#598774", "#5E8C79", "#62907D", "#679581", "#6C9986", "#729E8A", "#77A28F",
      "#7DA794", "#83AB99", "#88B09E", "#8EB4A3", "#94B9A8", "#9CBEAE", "#A3C3B4", "#AAC8B9",
      "#B2CDBF", "#B9D3C5", "#C1D8CB", "#C8DDD1",
      // Olive grove
      "#1B230F", "#1E2610", "#212A11", "#252D12", "#283113", "#2C3414", "#2F3815", "#323B16",
      "#363F17", "#394218", "#3C451A", "#40491B", "#434C1C", "#464F1D", "#4A531F", "#4E5720",
      "#525B23", "#566025", "#5A6427", "#5E6929", "#636D2C", "#67722E", "#6B7630", "#707A32",
      "#747E34", "#788236", "#7D8738", "#818B3A", "#868F3D", "#8A9340", "#8E9845", "#939C4A",
      "#97A04F", "#9BA454", "#9FA859", "#A3AC5E", "#A8B163", "#ADB66B", "#B3BB73", "#B8C07B",
      "#BEC583", "#C4CA8B", "#C9CF92", "#CFD49A",
      // Avocado skin and flesh
      "#172D0E", "#1A300F", "#1C3310", "#1F3611", "#223A12", "#253D13", "#284014", "#2B4315",
      "#2E4816", "#314C17", "#355118", "#385519", "#3C5A1A", "#3F5F1C", "#43631D", "#47681E",
      "#4B6B20", "#4F6F21", "#537323", "#577724", "#5C7B26", "#607F27", "#64832A", "#69882D",
      "#6E8C30", "#729033", "#779536", "#7C993A", "#819E3D", "#86A241", "#8BA745", "#91AB4A",
      "#96AF4F", "#9CB454", "#A2B858", "#A7BC5D", "#ADC163", "#B3C66C", "#B9CC75", "#BFD17E",
      "#C5D787", "#CBDC90", "#D1E298", "#D7E7A1",
      // Meadow grass and new shoots
      "#112F0D", "#12340F", "#143810", "#153D12", "#174213", "#184615", "#194B16", "#1B5018",
      "#1C5519", "#1E5A1B", "#1F5F1D", "#20631F", "#226821", "#236D23", "#257224", "#267726",
      "#287C28", "#2A822A", "#2C872C", "#2E8C2E", "#309130", "#329632", "#369B35", "#3B9F38",
      "#41A33B", "#46A83E", "#4BAC41", "#50B045", "#55B448", "#5AB84B", "#60BB50", "#66BE54",
      "#6CC158", "#72C45C", "#78C760", "#7DCA64", "#83CE68", "#8BD16F", "#92D575", "#9AD87C",
      "#A1DC82", "#A9DF88", "#B0E38F", "#B7E695",
      // Sunlight through young leaves
      "#344019", "#38451B", "#3C4A1E", "#404F20", "#445422", "#495A25", "#4D5F27", "#51642A",
      "#56692C", "#5B6E2E", "#5F732F", "#647831", "#697D33", "#6E8235", "#728737", "#788C39",
      "#7D923B", "#82973D", "#889C3F", "#8DA241", "#93A743", "#98AC45", "#9DB147", "#A2B449",
      "#A7B84A", "#ACBC4C", "#B0BF4E", "#B5C350", "#BAC752", "#BECA55", "#C3CE5C", "#C7D262",
      "#CBD669", "#CFD96F", "#D3DD75", "#D7E17B", "#DBE482", "#DEE78C", "#E1EA95", "#E4EC9F",
      "#E6EFA8", "#E9F1B1", "#ECF4BA", "#EFF6C3",
    ]
  },

].map(p => ({ ...p, name: getText(Object.keys(translations).find(k => translations[k]?.en === p.originalName) || '') || p.originalName }));
