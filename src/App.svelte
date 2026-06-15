<script lang="ts">
  import { onMount } from 'svelte';
  import SkyBackground from './lib/components/SkyBackground.svelte';
  import FurinBell from './lib/components/FurinBell.svelte';
  import { downloadFurin } from './lib/utils/capture';
  import { 
    type FurinState, 
    type Sticker, 
    deserializeState, 
    generateShareUrl 
  } from './lib/utils/share';
  import { initAudio, playChime } from './lib/utils/audio';

  // --- Theme configuration labels & options ---
  const themes = [
    { id: 'day', name: '청량한 낮 🌤️', desc: '뭉게구름이 떠다니는 푸른 여름 하늘' },
    { id: 'fireworks', name: '불꽃놀이 밤 🎆', desc: '클릭 시 밤하늘을 수놓는 화려한 불꽃' },
    { id: 'fireflies', name: '반딧불이 숲 숲 🌲', desc: '초록빛이 반짝이며 올라오는 몽환적인 숲' }
  ] as const;

  const glassTints = [
    { id: 'clear', name: '투명', color: 'rgba(255, 255, 255, 0.45)', border: 'rgba(255, 255, 255, 0.6)' },
    { id: 'cherry', name: '벚꽃', color: 'rgba(255, 182, 193, 0.5)', border: 'rgba(255, 182, 193, 0.7)' },
    { id: 'ocean', name: '바다', color: 'rgba(135, 206, 250, 0.5)', border: 'rgba(135, 206, 250, 0.7)' },
    { id: 'lemon', name: '레몬', color: 'rgba(255, 255, 150, 0.5)', border: 'rgba(255, 255, 150, 0.7)' },
    { id: 'lavender', name: '라벤더', color: 'rgba(230, 230, 250, 0.5)', border: 'rgba(230, 230, 250, 0.7)' },
    { id: 'mint', name: '민트', color: 'rgba(168, 230, 207, 0.5)', border: 'rgba(168, 230, 207, 0.7)' }
  ] as const;

  const tanzakuColors = [
    { id: 'white', name: '순백', bg: '#fafaf9', border: '#78716c' },
    { id: 'sakura', name: '벚꽃', bg: '#ffe5ec', border: '#f43f5e' },
    { id: 'ocean', name: '하늘', bg: '#e0f2fe', border: '#0ea5e9' },
    { id: 'bamboo', name: '대나무', bg: '#f0fdf4', border: '#22c55e' },
    { id: 'gold', name: '금빛', bg: '#fef9c3', border: '#eab308' }
  ] as const;

  const emojiStickers = [
    '🌸', '🌊', '🍋', '🎐', '🎋', '🎏', '🍃', '✨', '💫', 
    '🍉', '🍊', '🍍', '🐚', '🐟', '🐇', '🐈', '🏮', '❤️'
  ];

  // --- Svelte 5 Runes for App State ---
  let theme = $state<'day' | 'fireworks' | 'fireflies'>('day');
  let bellColor = $state<string>('clear');
  let stickers = $state<Sticker[]>([]);
  let tanzakuText = $state<string>('여름날의 여운');
  let tanzakuColor = $state<string>('white');
  let windSpeed = $state<'none' | 'gentle' | 'medium' | 'strong'>('gentle');
  let activeStickerId = $state<string | null>(null);

  // UI status
  let shareStatus = $state<'idle' | 'copied' | 'error'>('idle');
  let isCapturing = $state(false);

  // Ambient lighting & firework flash states
  let flashColor = $state<string | null>(null);
  let flashTimeout: any;

  function handleExplosion(hue: number) {
    if (flashTimeout) clearTimeout(flashTimeout);
    // Convert HSL to HSLA with 0.15 opacity for subtle room reflections
    flashColor = `hsla(${hue}, 88%, 68%, 0.15)`;
    flashTimeout = setTimeout(() => {
      flashColor = null;
    }, 450);
  }

  // Room frame class (Dim room interior around window frame)
  let roomFrameClass = $derived(
    theme === 'day'
      ? 'from-[#2a1a16] to-[#140c0b] border-[#0c0706] shadow-[inset_0_0_20px_rgba(0,0,0,0.8)]'
      : theme === 'fireworks'
      ? 'from-[#05070a] to-[#010204] border-black shadow-[inset_0_0_20px_rgba(0,0,0,0.9)]'
      : 'from-[#010c09] to-[#000201] border-black shadow-[inset_0_0_20px_rgba(0,0,0,0.92)]'
  );

  // Open window sash frames style matching the wood/slate/forest themes
  let windowSashFrameClass = $derived(
    theme === 'day'
      ? 'border-[#2a1a16] bg-[#3a201a]/15 text-slate-100'
      : theme === 'fireworks'
      ? 'border-[#020305] bg-[#0b0f19]/20 text-slate-100'
      : 'border-[#000403] bg-[#052018]/15 text-slate-100'
  );

  // Ledge/sill color class at the bottom (dim wood/slate sill)
  let windowSillClass = $derived(
    theme === 'day'
      ? 'from-[#3a201a] to-[#20100c] border-[#0c0706] text-amber-200/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]'
      : theme === 'fireworks'
      ? 'from-[#0d131f] to-[#04060a] border-black text-indigo-300/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.01)]'
      : 'from-[#031812] to-[#000504] border-black text-emerald-300/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.01)]'
  );

  // Ambient room atmosphere light overlay background
  let ambientOverlayStyle = $derived(
    theme === 'day'
      ? 'radial-gradient(circle at 50% 30%, rgba(253, 224, 71, 0.12) 0%, rgba(0, 0, 0, 0.3) 100%)'
      : theme === 'fireworks'
      ? (flashColor 
          ? `radial-gradient(circle at 50% 40%, ${flashColor} 0%, rgba(15, 23, 42, 0.3) 100%)`
          : 'radial-gradient(circle at 50% 40%, rgba(99, 102, 241, 0.05) 0%, rgba(0, 0, 0, 0.45) 100%)')
      : 'radial-gradient(circle at 50% 50%, rgba(52, 211, 153, 0.08) 0%, rgba(0, 0, 0, 0.4) 100%)'
  );

  // Wallpaper background color class
  let roomWallBgClass = $derived(
    theme === 'day' ? 'bg-[#f5ebd6]' : theme === 'fireworks' ? 'bg-[#090d16]' : 'bg-[#03110d]'
  );

  // Tatami floor background style
  let tatamiBgStyle = $derived(
    theme === 'day'
      ? 'background: repeating-linear-gradient(90deg, #dfd2b1, #dfd2b1 40px, #d2c5a0 40px, #d2c5a0 41px, #c8b991 41px, #c8b991 42px); border-color: #4e342e;'
      : theme === 'fireworks'
      ? 'background: repeating-linear-gradient(90deg, #101520, #101520 40px, #0b0f18 40px, #0b0f18 41px, #080b11 41px, #080b11 42px); border-color: #0f172a;'
      : 'background: repeating-linear-gradient(90deg, #051611, #051611 40px, #030f0c 40px, #030f0c 41px, #020a08 41px, #020a08 42px); border-color: #020d0a;'
  );

  // Retro fan main body color
  let retroFanColor = $derived(
    theme === 'day' ? '#558b2f' : theme === 'fireworks' ? '#334155' : '#064e3b'
  );

  // Retro fan blades spin speed & play state
  let fanSpeedSec = $derived(
    windSpeed === 'gentle' ? '2.0s' :
    windSpeed === 'medium' ? '0.8s' :
    windSpeed === 'strong' ? '0.28s' : '0s'
  );
  let fanPlayState = $derived(windSpeed === 'none' ? 'paused' : 'running');

  // Derived state to group current configuration
  let currentState = $derived<FurinState>({
    theme,
    bellColor,
    stickers,
    tanzakuText,
    windSpeed
  });

  // --- Actions ---

  // Add a sticker emoji to the bell
  function addSticker(emoji: string) {
    initAudio(); // Initialize audio context on interaction
    
    const id = Math.random().toString(36).substring(2, 9);
    // Add to random position near center of bell surface
    const x = 35 + Math.random() * 30;
    const y = 30 + Math.random() * 30;
    
    stickers = [
      ...stickers,
      { id, emoji, x, y, scale: 1.0, rotation: 0 }
    ];
    activeStickerId = id;
    
    // Play light click sound
    playChime(0.3, 1.3);
  }

  // Clear all stickers
  function clearAllStickers() {
    stickers = [];
    activeStickerId = null;
    playChime(0.2, 0.9);
  }

  // Trigger manual wind strike (play sound + swing bell)
  function triggerManualStrike() {
    initAudio();
    const currentIntensity = 
      windSpeed === 'gentle' ? 0.45 :
      windSpeed === 'medium' ? 0.7 :
      windSpeed === 'strong' ? 0.95 : 0.6;
    
    playChime(currentIntensity, 1.0);
  }

  // Copy share URL to clipboard
  async function copyShareUrl() {
    initAudio();
    try {
      const shareUrl = generateShareUrl(currentState);
      await navigator.clipboard.writeText(shareUrl);
      shareStatus = 'copied';
      playChime(0.4, 1.25);
      
      setTimeout(() => {
        shareStatus = 'idle';
      }, 3000);
    } catch (err) {
      console.error('Copy failed:', err);
      shareStatus = 'error';
      setTimeout(() => {
        shareStatus = 'idle';
      }, 3000);
    }
  }

  // Save bell canvas image immediately
  async function saveImage() {
    initAudio();
    isCapturing = true;
    playChime(0.4, 1.1);
    
    // Tiny delay to let Svelte layout sync if active sticker indicator was hidden
    activeStickerId = null; 
    await new Promise((resolve) => setTimeout(resolve, 80));
    
    await downloadFurin('furin-preview-area', `my-summer-furin-${Date.now()}`);
    isCapturing = false;
  }

  // Initialize and check for URL state on mount
  onMount(() => {
    // Attempt to parse state from URL query parameter
    const params = new URLSearchParams(window.location.search);
    const serializedState = params.get('state');
    if (serializedState) {
      const decodedState = deserializeState(serializedState);
      if (decodedState) {
        theme = decodedState.theme;
        bellColor = decodedState.bellColor;
        stickers = decodedState.stickers;
        tanzakuText = decodedState.tanzakuText;
        windSpeed = decodedState.windSpeed;
      }
    }
    
    // Add a global click listener to activate AudioContext on first touch
    const handleFirstTouch = () => {
      initAudio();
      window.removeEventListener('click', handleFirstTouch);
      window.removeEventListener('touchstart', handleFirstTouch);
    };
    window.addEventListener('click', handleFirstTouch);
    window.addEventListener('touchstart', handleFirstTouch);
  });
</script>

<main 
  class="w-screen h-screen overflow-hidden font-sans flex flex-col-reverse md:flex-row wallpaper-hanji select-none {theme === 'day' ? '' : 'theme-dark'}"
  style="--wallpaper-bg: {theme === 'day' ? '#f5ebd6' : theme === 'fireworks' ? '#090d16' : '#03110d'};"
>
  
  <!-- LEFT PANEL: Room Wall with Customizer Panel (z-30) -->
  <div class="w-full md:w-[450px] lg:w-[480px] h-[42vh] md:h-full flex flex-col items-center justify-center p-4 md:p-8 z-30 relative">
    <div 
      id="customizer-panel"
      class="w-full h-full bg-slate-950/70 border border-slate-800/80 backdrop-blur-xl flex flex-col shadow-2xl transition-all duration-500 rounded-2xl overflow-hidden"
    >
      
      <!-- Header Title -->
      <div class="p-4 md:p-6 border-b border-slate-800/80 flex justify-between items-center">
        <div>
          <h1 class="text-lg md:text-xl font-bold tracking-tight text-white flex items-center gap-2">
            여름날의 여운 🎐
          </h1>
          <p class="text-xs text-slate-400 mt-0.5">나만의 풍경을 커스텀하고 힐링해보세요</p>
        </div>
        
        <!-- Quick clear stickers -->
        {#if stickers.length > 0}
          <button
            type="button"
            onclick={clearAllStickers}
            class="text-[11px] font-medium text-red-400 hover:text-red-300 transition-colors border border-red-500/20 bg-red-950/30 px-2.5 py-1 rounded-lg"
          >
            스티커 리셋
          </button>
        {/if}
      </div>

    <!-- Scrollable configuration body -->
    <div class="flex-grow overflow-y-auto p-4 md:p-6 space-y-6 md:space-y-7 custom-scrollbar pb-24 md:pb-6">
      
      <!-- Theme Selection -->
      <div class="space-y-2">
        <span class="text-xs font-semibold text-slate-400 uppercase tracking-wider block">배경 하늘 테마</span>
        <div class="grid grid-cols-3 gap-2">
          {#each themes as t}
            <button
              type="button"
              onclick={() => { theme = t.id; initAudio(); }}
              class="flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all duration-300 relative group {theme === t.id ? 'border-indigo-500 bg-indigo-500/10 text-white shadow-md' : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:border-slate-700 hover:text-slate-200'}"
            >
              <span class="text-sm font-medium tracking-tight mb-1">{t.name}</span>
              <span class="text-[9px] leading-tight text-slate-500 group-hover:text-slate-400">{t.desc.split(' ')[0]}</span>
            </button>
          {/each}
        </div>
      </div>

      <!-- Glass color selection -->
      <div class="space-y-2.5">
        <span class="text-xs font-semibold text-slate-400 uppercase tracking-wider flex justify-between">
          <span>유리 구체 색상</span>
          <span class="text-[11px] text-indigo-400 font-medium capitalize">{bellColor}</span>
        </span>
        <div class="flex flex-wrap gap-2.5">
          {#each glassTints as tintOption}
            <button
              type="button"
              onclick={() => { bellColor = tintOption.id; initAudio(); }}
              class="relative w-10 h-10 rounded-full border-2 transition-all duration-300 active:scale-90 flex items-center justify-center {bellColor === tintOption.id ? 'border-indigo-400 ring-2 ring-indigo-500/20 scale-105' : 'border-slate-800 hover:border-slate-600'}"
              style="background: {tintOption.color};"
              title={tintOption.name}
            >
              {#if bellColor === tintOption.id}
                <span class="w-1.5 h-1.5 rounded-full bg-slate-900/75"></span>
              {/if}
            </button>
          {/each}
        </div>
      </div>

      <!-- Sticker customizer (add sticker) -->
      <div class="space-y-3">
        <div>
          <span class="text-xs font-semibold text-slate-400 uppercase tracking-wider block">풍경 스티커 꾸미기</span>
          <p class="text-[10px] text-slate-500 mt-0.5">이모지를 눌러 풍경에 붙이고, 드래그하여 배치하세요</p>
        </div>
        <div class="grid grid-cols-6 gap-2 bg-slate-900/40 border border-slate-800/60 p-3 rounded-xl">
          {#each emojiStickers as emoji}
            <button
              type="button"
              onclick={() => addSticker(emoji)}
              class="w-full aspect-square rounded-lg flex items-center justify-center text-2xl hover:bg-slate-800/80 active:scale-90 transition-all cursor-pointer"
            >
              {emoji}
            </button>
          {/each}
        </div>
      </div>

      <!-- Tanzaku Typography (Wish Paper) -->
      <div class="space-y-3">
        <label for="wish-input" class="text-xs font-semibold text-slate-400 uppercase tracking-wider block">종이(탄자쿠) 꾸미기</label>
        
        <!-- Text Input -->
        <div class="relative">
          <input
            id="wish-input"
            type="text"
            bind:value={tanzakuText}
            maxlength="12"
            placeholder="바라는 소원을 입력하세요..."
            class="w-full px-4 py-3 bg-slate-900/60 border border-slate-800 rounded-xl text-slate-200 placeholder-slate-600 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 transition-all font-serif"
          />
          <span class="absolute right-3 top-3 text-[10px] text-slate-600 font-mono">
            {tanzakuText.length}/12
          </span>
        </div>

        <!-- Paper Color Dots -->
        <div class="flex items-center gap-2 pt-1">
          <span class="text-[11px] text-slate-500">종이 재질:</span>
          <div class="flex gap-2">
            {#each tanzakuColors as paper}
              <button
                type="button"
                onclick={() => { tanzakuColor = paper.id; initAudio(); }}
                class="w-6 h-6 rounded-md border transition-all hover:scale-105 flex items-center justify-center {tanzakuColor === paper.id ? 'ring-2 ring-indigo-500 border-indigo-400 scale-105' : 'border-slate-800'}"
                style="background-color: {paper.bg};"
                title={paper.name}
              >
                {#if tanzakuColor === paper.id}
                  <span class="w-1 h-1 rounded-full bg-slate-900"></span>
                {/if}
              </button>
            {/each}
          </div>
        </div>
      </div>

      <!-- Wind Control (Swing intensity) -->
      <div class="space-y-2.5">
        <span class="text-xs font-semibold text-slate-400 uppercase tracking-wider block">바람 세기 설정</span>
        <div class="grid grid-cols-4 gap-2">
          {#each ['none', 'gentle', 'medium', 'strong'] as speed}
            <button
              type="button"
              onclick={() => { windSpeed = speed as any; initAudio(); }}
              class="py-2.5 rounded-xl border text-center transition-all capitalize text-xs font-semibold {windSpeed === speed ? 'border-indigo-500 bg-indigo-500/10 text-indigo-300' : 'border-slate-800 bg-slate-900/40 text-slate-500 hover:border-slate-700 hover:text-slate-300'}"
            >
              {speed === 'none' ? '정지' : speed === 'gentle' ? '산들바람' : speed === 'medium' ? '보통바람' : '강풍'}
            </button>
          {/each}
        </div>
      </div>

    </div>

    <!-- Bottom Actions sticky panel -->
    <div class="absolute bottom-0 left-0 right-0 p-4 bg-slate-950/90 border-t border-slate-900/95 flex gap-3 z-30">
      
      <!-- SHARE LINK BUTTON -->
      <div class="relative flex-1">
        <button
          type="button"
          onclick={copyShareUrl}
          class="w-full py-3.5 px-4 rounded-xl font-semibold text-xs tracking-wider uppercase flex items-center justify-center gap-2 cursor-pointer shadow-lg active:scale-98 transition-all {shareStatus === 'copied' ? 'bg-emerald-600 hover:bg-emerald-500 text-white' : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 hover:border-slate-700'}"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            {#if shareStatus === 'copied'}
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7" />
            {:else}
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" d="M8.684 10.742l4.908-2.454m0 7.424l-4.908-2.454M21 12a3 3 0 11-6 0 3 3 0 016 0zm-11-7a3 3 0 11-6 0 3 3 0 016 0zm0 14a3 3 0 11-6 0 3 3 0 016 0z" />
            {/if}
          </svg>
          <span>{shareStatus === 'copied' ? '공유 링크 복사됨!' : '여름 공유하기 (Link)'}</span>
        </button>
      </div>

      <!-- DOWNLOAD PNG BUTTON -->
      <button
        type="button"
        onclick={saveImage}
        disabled={isCapturing}
        class="flex-1 py-3.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs tracking-wider uppercase flex items-center justify-center gap-2 cursor-pointer shadow-lg hover:shadow-indigo-500/10 disabled:opacity-50 disabled:cursor-not-allowed active:scale-98 transition-all"
      >
        {#if isCapturing}
          <div class="w-3.5 h-3.5 rounded-full border-2 border-white/20 border-t-white animate-spin"></div>
          <span>캡처 중...</span>
        {:else}
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          <span>이미지 다운로드 (PNG)</span>
        {/if}
      </button>

    </div> <!-- Close Bottom Actions sticky panel -->
  </div> <!-- Close #customizer-panel -->
</div> <!-- Close LEFT PANEL wrapper -->

  <!-- RIGHT PANEL: Window Area showing the Sky (z-10) -->
  <div class="flex-grow h-[58vh] md:h-full flex items-center justify-center p-4 md:p-8 z-10 relative">
    
    <!-- Visual Preview Canvas (The Window Casing, z-0) -->
    <div 
      id="furin-preview-area"
      class="relative w-full h-full max-w-[360px] max-h-full aspect-[3/4] rounded-none overflow-hidden flex flex-col items-center justify-between p-5 shadow-2xl transition-all duration-500 border border-black/45 z-0"
      style="
        box-shadow: 0 20px 40px -10px rgba(0, 0, 0, 0.6);
      "
    >
      <!-- 1. Sky Background (z-0) -->
      <div class="absolute inset-0 z-0 pointer-events-none">
        <SkyBackground {theme} onExplode={handleExplosion} />
      </div>

      <!-- 2. Wind Overlay Effect (z-1) -->
      {#if windSpeed !== 'none'}
        <div 
          class="absolute inset-x-6 top-6 bottom-12 z-1 pointer-events-none overflow-hidden"
          style="mix-blend-mode: screen;"
        >
          <div class="wind-glow-line" style="--wind-speed: {windSpeed}; opacity: 0.2;"></div>
        </div>
      {/if}

      <!-- 3. Open Window Sashes Pushed to the Sides (z-10, behind chime) -->
      <div class="absolute inset-x-6 top-6 bottom-12 z-10 pointer-events-none">
        <!-- Left window sash (swung open slightly) -->
        <div class="absolute top-0 bottom-0 left-0 w-8 border-r border-y transition-all duration-1000 {windowSashFrameClass}" style="transform: perspective(400px) rotateY(28deg); transform-origin: left center;">
          <div class="absolute inset-1.5 border border-white/5 bg-white/5 backdrop-blur-[1px]"></div>
        </div>
        <!-- Right window sash (swung open slightly) -->
        <div class="absolute top-0 bottom-0 right-0 w-8 border-l border-y transition-all duration-1000 {windowSashFrameClass}" style="transform: perspective(400px) rotateY(-28deg); transform-origin: right center;">
          <div class="absolute inset-1.5 border border-white/5 bg-white/5 backdrop-blur-[1px]"></div>
        </div>
        
        <!-- Window Aperture Shadow (Vignette) -->
        <div class="absolute inset-0 z-11 pointer-events-none rounded-[1px] shadow-[inset_0_0_35px_rgba(0,0,0,0.85)] border border-black/55"></div>
      </div>

      <!-- 4. Room Interior Silhouette Borders (z-20, Left, Right, Top wall frame) -->
      <!-- Top wall frame (h-8) -->
      <div class="absolute top-0 left-0 right-0 h-8 z-20 bg-gradient-to-b border-b pointer-events-none transition-all duration-1000 {roomFrameClass}"></div>
      <!-- Left wall frame (w-8) -->
      <div class="absolute top-0 bottom-0 left-0 w-8 z-20 bg-gradient-to-r border-r pointer-events-none transition-all duration-1000 {roomFrameClass}"></div>
      <!-- Right wall frame (w-8) -->
      <div class="absolute top-0 bottom-0 right-0 w-8 z-20 bg-gradient-to-l border-l pointer-events-none transition-all duration-1000 {roomFrameClass}"></div>

      <!-- Ambient Window Ledge Light Overlay (z-22, colors window casing and sill) -->
      <div 
        class="absolute inset-0 z-22 pointer-events-none transition-all duration-500 {theme === 'fireflies' ? 'room-pulse-active' : ''}"
        style="
          background: {ambientOverlayStyle};
          mix-blend-mode: {theme === 'day' ? 'color-burn' : 'screen'};
        "
      ></div>

      <!-- 5. Window Sill Ledge at the bottom (z-24) -->
      <div 
        class="absolute bottom-0 left-0 right-0 h-12 z-24 bg-gradient-to-t border-t flex items-center justify-center pointer-events-none transition-all duration-1000 {windowSillClass}"
      >
        <div class="absolute top-0 left-0 right-0 h-[2.5px] bg-black/35"></div>
        <span class="text-[10px] font-serif tracking-widest relative z-10 select-none">
          푸른 여름날의 여운을 담다
        </span>
      </div>

      <!-- 6. Wind indicator header (z-25, above room walls) -->
      <div class="absolute top-10 left-1/2 -translate-x-1/2 z-25 flex flex-col items-center gap-1 text-white/50 text-[10px] font-mono tracking-wider pointer-events-none">
        <span>🎐 SUMMER WIND CHIME</span>
        <span class="flex items-center gap-1.5">
          <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
          WIND: {windSpeed.toUpperCase()}
        </span>
      </div>

      <!-- 7. The main interactive Glassmorphic Bell (z-15, hanging in window recess) -->
      <div class="absolute top-[28px] bottom-12 left-6 right-6 z-15 flex flex-col items-end justify-start pr-8 md:pr-12 pointer-events-none">
        <div class="furin-wrapper pointer-events-auto origin-top transition-transform duration-300">
          <FurinBell 
            windIntensity={windSpeed}
            tint={bellColor}
            {tanzakuText}
            tanzakuColor={tanzakuColor}
            bind:stickers={stickers}
            bind:activeStickerId={activeStickerId}
          />
        </div>
      </div>
    </div>

    <!-- Floating manual wind trigger button overlay (z-30) -->
    <div class="absolute bottom-6 right-6 md:bottom-10 md:right-10 z-30 flex gap-2">
      <button 
        type="button"
        onclick={triggerManualStrike}
        class="flex items-center gap-2 px-4 py-2.5 rounded-full glass-panel text-white hover:bg-white/15 active:scale-95 transition-all text-xs font-medium tracking-wide shadow-lg border border-white/10"
      >
        <span>🎐 풍경 흔들기 (Swing)</span>
      </button>
    </div>

  </div>
</main>

<style>
  /* Premium wind overlay animations */
  @keyframes wind-drift-anim {
    0% {
      transform: translateX(-100%) translateY(0) skewX(-20deg);
    }
    50% {
      transform: translateX(50vw) translateY(10px) skewX(-20deg);
    }
    100% {
      transform: translateX(100vw) translateY(0) skewX(-20deg);
    }
  }

  .wind-glow-line {
    position: absolute;
    top: 25%;
    left: 0;
    width: 320px;
    height: 1.5px;
    background: linear-gradient(to right, transparent, rgba(255, 255, 255, 0.45) 50%, transparent);
    filter: blur(1px);
    animation: wind-drift-anim var(--anim-speed, 5.5s) linear infinite;
  }

  .wind-glow-line[style*="WIND: gentle"] {
    --anim-speed: 6.5s;
  }

  .wind-glow-line[style*="WIND: medium"] {
    --anim-speed: 4.2s;
    height: 2px;
  }

  .wind-glow-line[style*="WIND: strong"] {
    --anim-speed: 2.3s;
    height: 3px;
    background: linear-gradient(to right, transparent, rgba(255, 255, 255, 0.7) 50%, transparent);
  }

  /* Custom scrollbar styling for control sidebar */
  .custom-scrollbar::-webkit-scrollbar {
    width: 6px;
  }
  .custom-scrollbar::-webkit-scrollbar-track {
    background: transparent;
  }
  .custom-scrollbar::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.08);
    border-radius: 4px;
  }
  .custom-scrollbar::-webkit-scrollbar-thumb:hover {
    background: rgba(255, 255, 255, 0.16);
  }

  /* Firefly forest pulsing ambient room lighting */
  @keyframes room-pulse-emerald {
    0%, 100% {
      opacity: 0.65;
    }
    50% {
      opacity: 1.0;
    }
  }

  .room-pulse-active {
    animation: room-pulse-emerald 4.5s ease-in-out infinite;
  }

  /* Hanji Paper Wallpaper Texture */
  .wallpaper-hanji {
    background-color: var(--wallpaper-bg, #f5ebd6);
    background-image: 
      repeating-linear-gradient(45deg, rgba(0, 0, 0, 0.02) 0px, rgba(0, 0, 0, 0.02) 1px, transparent 1px, transparent 12px),
      repeating-linear-gradient(-45deg, rgba(0, 0, 0, 0.02) 0px, rgba(0, 0, 0, 0.02) 1px, transparent 1px, transparent 12px),
      radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.15), rgba(0, 0, 0, 0.05));
    background-size: 24px 24px, 24px 24px, 100% 100%;
    position: relative;
    box-shadow: inset 0 0 40px rgba(0,0,0,0.08);
  }

  /* Fine fibers effect for Hanji */
  .wallpaper-hanji::before {
    content: "";
    position: absolute;
    inset: 0;
    opacity: 0.12;
    pointer-events: none;
    background-image: 
      repeating-linear-gradient(0deg, transparent, transparent 4px, rgba(0,0,0,0.02) 4px, rgba(0,0,0,0.02) 5px),
      repeating-linear-gradient(90deg, transparent, transparent 4px, rgba(0,0,0,0.02) 4px, rgba(0,0,0,0.02) 5px);
    mix-blend-mode: multiply;
  }

  /* Dark theme overrides for Hanji wallpaper */
  .theme-dark.wallpaper-hanji {
    background-image: 
      repeating-linear-gradient(45deg, rgba(255, 255, 255, 0.012) 0px, rgba(255, 255, 255, 0.012) 1px, transparent 1px, transparent 12px),
      repeating-linear-gradient(-45deg, rgba(255, 255, 255, 0.012) 0px, rgba(255, 255, 255, 0.012) 1px, transparent 1px, transparent 12px),
      radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.02), rgba(0, 0, 0, 0.4));
    background-size: 24px 24px, 24px 24px, 100% 100%;
  }

  .theme-dark.wallpaper-hanji::before {
    background-image: 
      repeating-linear-gradient(0deg, transparent, transparent 4px, rgba(255,255,255,0.01) 4px, rgba(255,255,255,0.01) 5px),
      repeating-linear-gradient(90deg, transparent, transparent 4px, rgba(255,255,255,0.01) 4px, rgba(255,255,255,0.01) 5px);
    mix-blend-mode: screen;
  }

  /* Container Query for dynamic scaling of Furin chime */
  #furin-preview-area {
    container-type: size;
    container-name: window-container;
  }

  .furin-wrapper {
    transform-origin: top center;
    transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }

  @container window-container (max-height: 450px) {
    .furin-wrapper {
      transform: scale(0.9);
    }
  }

  @container window-container (max-height: 410px) {
    .furin-wrapper {
      transform: scale(0.8);
    }
  }

  @container window-container (max-height: 370px) {
    .furin-wrapper {
      transform: scale(0.7);
    }
  }

  @container window-container (max-height: 330px) {
    .furin-wrapper {
      transform: scale(0.62);
    }
  }

  @container window-container (max-height: 290px) {
    .furin-wrapper {
      transform: scale(0.55);
    }
  }
</style>
