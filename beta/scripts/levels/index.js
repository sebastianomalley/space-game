// All levels in order. To add a level, create levelN.js and add it here.
import level1 from './level1.js?v=202612112051';
import level2 from './level2.js?v=202612112051';
import level3 from './level3.js?v=202612112051';
import level4 from './level4.js?v=202612112051';
import level5 from './level5.js?v=202612112051';
import level6 from './level6.js?v=202612112051';
import level7 from './level7.js?v=202612112051';
import level8 from './level8.js?v=202612112051';
import level9 from './level9.js?v=202612112051';
import level10 from './level10.js?v=202612112051';
import level11 from './level11.js?v=202612112051';
import level12 from './level12.js?v=202612112051';

export const levels = [level1, level2, level3, level4, level5, level6, level7, level8, level9, level10, level11, level12];

// The current level's settings.
export const levelConfig = (level) => levels[level - 1] || levels[0];
export const isBossLevel = (level) => !!levelConfig(level).boss;
export const isFinalLevel = (level) => level >= levels.length;
