/** 논리 해상도 (PRD 3.1) */
export const GAME_WIDTH = 480;
export const GAME_HEIGHT = 640;

/** 고정 타임스텝: 60Hz */
export const TICK_RATE = 60;
export const TICK_MS = 1000 / TICK_RATE;

/** 배경 스크롤 속도 (px/초). 지상 오브젝트도 이 속도로 내려온다 */
export const SCROLL_SPEED = 40;

/** 배경 타일 크기 (PRD 7) */
export const TILE_SIZE = 32;

/** 플레이어 */
export const PLAYER_SPEED = 200; // px/초
export const PLAYER_SIZE = 24; // 그림 크기
export const PLAYER_HIT_RADIUS = 5; // 피격 판정 반지름 (그림보다 작게)
export const PLAYER_MARGIN = 12; // 화면 가장자리 여백
export const START_LIVES = 3;
export const RESPAWN_DELAY = 1.5; // 초
export const INVINCIBLE_TIME = 2; // 리스폰 후 무적 (PRD 3.2)

/** 1UP (PRD 3.5): 20,000점, 이후 60,000점마다 */
export const EXTEND_FIRST = 20_000;
export const EXTEND_EVERY = 60_000;

/** 샷 (PRD 3.2) */
export const SHOT_SPEED = 720; // px/초
export const SHOT_INTERVAL = 0.08; // 연사 간격(초)
export const SHOT_RADIUS = 4;
export const SHOT_POOL_SIZE = 64;

/** 폭탄 (PRD 3.2) */
export const BOMB_RANGE = 140; // 기체 앞 조준 거리
export const BOMB_FLIGHT_TIME = 0.45; // 투하부터 착탄까지(초)
export const BOMB_BLAST_RADIUS = 18;

/** 적 */
export const ENEMY_POOL_SIZE = 48;
export const GROUND_POOL_SIZE = 32;
export const ENEMY_BULLET_SPEED = 170;
export const ENEMY_BULLET_RADIUS = 3;
export const ENEMY_BULLET_POOL_SIZE = 200;
export const EXPLOSION_POOL_SIZE = 48;
