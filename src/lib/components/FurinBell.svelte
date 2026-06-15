<script lang="ts">
  import { playChime } from '../utils/audio';
  import type { Sticker } from '../utils/share';

  // Props using Svelte 5 props runes
  let {
    windIntensity = 'none', // 'none' | 'gentle' | 'medium' | 'strong'
    tint = 'clear',         // 'clear' | 'cherry' | 'ocean' | 'lemon' | 'lavender' | 'mint' | or custom hex
    tanzakuText = 'Cool Breeze',
    tanzakuColor = 'white', // 'white' | 'sakura' | 'ocean' | 'bamboo' | 'gold'
    stickers = $bindable([]),
    activeStickerId = $bindable(null)
  } = $props<{
    windIntensity?: 'none' | 'gentle' | 'medium' | 'strong';
    tint?: string;
    tanzakuText?: string;
    tanzakuColor?: string;
    stickers?: Sticker[];
    activeStickerId?: string | null;
  }>();

  // Local state
  let isStriking = $state(false);

  // Computed class for swing animation based on wind
  let swingClass = $derived(
    windIntensity === 'gentle' ? 'animate-swing-gentle' :
    windIntensity === 'medium' ? 'animate-swing-medium' :
    windIntensity === 'strong' ? 'animate-swing-strong' : ''
  );

  // Find the currently active sticker
  let activeSticker = $derived(stickers.find((s: Sticker) => s.id === activeStickerId) || null);

  // Trigger a physical chime sound and a visual strike animation
  function triggerChime(intensity = 0.5) {
    isStriking = true;
    playChime(intensity, 1.0);
    // Reset strike flag after transition completes
    setTimeout(() => {
      isStriking = false;
    }, 350);
  }

  // Manual click on the bell body
  function onBellClick(e: MouseEvent) {
    // Avoid triggering chime if clicking on active sticker controls
    if (e.target instanceof HTMLElement && e.target.closest('.sticker-btn')) {
      return;
    }
    triggerChime(0.8);
  }

  // Helper: Hex to RGBA conversion for custom color support
  function hexToRgba(hex: string, alpha: number): string {
    hex = hex.replace(/^#/, '');
    let r = 255, g = 255, b = 255;
    if (hex.length === 3) {
      r = parseInt(hex[0] + hex[0], 16);
      g = parseInt(hex[1] + hex[1], 16);
      b = parseInt(hex[2] + hex[2], 16);
    } else if (hex.length === 6) {
      r = parseInt(hex.substring(0, 2), 16);
      g = parseInt(hex.substring(2, 4), 16);
      b = parseInt(hex.substring(4, 6), 16);
    }
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  // Glass bell gradient background resolver
  function getGlassBackground(t: string): string {
    if (t.startsWith('#')) {
      const light = hexToRgba(t, 0.45);
      const dark = hexToRgba(t, 0.12);
      const accent = hexToRgba(t, 0.5);
      return `radial-gradient(circle at 30% 30%, ${light} 0%, ${dark} 60%, ${accent} 100%)`;
    }
    switch (t) {
      case 'cherry':
        return 'radial-gradient(circle at 30% 30%, rgba(255, 182, 193, 0.6) 0%, rgba(255, 228, 225, 0.15) 60%, rgba(219, 112, 147, 0.45) 100%)';
      case 'ocean':
        return 'radial-gradient(circle at 30% 30%, rgba(135, 206, 250, 0.65) 0%, rgba(240, 248, 255, 0.15) 60%, rgba(70, 130, 180, 0.5) 100%)';
      case 'lemon':
        return 'radial-gradient(circle at 30% 30%, rgba(255, 255, 150, 0.6) 0%, rgba(255, 255, 224, 0.15) 60%, rgba(218, 165, 32, 0.5) 100%)';
      case 'lavender':
        return 'radial-gradient(circle at 30% 30%, rgba(230, 230, 250, 0.7) 0%, rgba(245, 245, 250, 0.15) 60%, rgba(147, 112, 219, 0.5) 100%)';
      case 'mint':
        return 'radial-gradient(circle at 30% 30%, rgba(168, 230, 207, 0.6) 0%, rgba(240, 255, 240, 0.15) 60%, rgba(46, 139, 87, 0.45) 100%)';
      case 'clear':
      default:
        return 'radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.45) 0%, rgba(255, 255, 255, 0.1) 60%, rgba(255, 255, 255, 0.3) 100%)';
    }
  }

  function getGlassBorderColor(t: string): string {
    if (t.startsWith('#')) return hexToRgba(t, 0.5);
    switch (t) {
      case 'cherry': return 'rgba(255, 182, 193, 0.6)';
      case 'ocean': return 'rgba(135, 206, 250, 0.6)';
      case 'lemon': return 'rgba(255, 255, 150, 0.6)';
      case 'lavender': return 'rgba(230, 230, 250, 0.6)';
      case 'mint': return 'rgba(168, 230, 207, 0.6)';
      case 'clear':
      default: return 'rgba(255, 255, 255, 0.5)';
    }
  }

  function getGlassBoxShadow(t: string): string {
    if (t.startsWith('#')) {
      const shadowColor = hexToRgba(t, 0.3);
      return `inset 0 15px 25px rgba(255,255,255,0.6), inset 5px 0 15px rgba(255,255,255,0.25), inset -5px -5px 15px ${shadowColor}, 0 10px 20px rgba(0,0,0,0.2)`;
    }
    switch (t) {
      case 'cherry':
        return 'inset 0 15px 25px rgba(255,255,255,0.6), inset 5px 0 15px rgba(255,255,255,0.25), inset -5px -5px 15px rgba(219, 112, 147, 0.3), 0 10px 20px rgba(0,0,0,0.2)';
      case 'ocean':
        return 'inset 0 15px 25px rgba(255,255,255,0.6), inset 5px 0 15px rgba(255,255,255,0.25), inset -5px -5px 15px rgba(70, 130, 180, 0.3), 0 10px 20px rgba(0,0,0,0.2)';
      case 'lemon':
        return 'inset 0 15px 25px rgba(255,255,255,0.6), inset 5px 0 15px rgba(255,255,255,0.25), inset -5px -5px 15px rgba(218, 165, 32, 0.3), 0 10px 20px rgba(0,0,0,0.2)';
      case 'lavender':
        return 'inset 0 15px 25px rgba(255,255,255,0.6), inset 5px 0 15px rgba(255,255,255,0.25), inset -5px -5px 15px rgba(147, 112, 219, 0.3), 0 10px 20px rgba(0,0,0,0.2)';
      case 'mint':
        return 'inset 0 15px 25px rgba(255,255,255,0.6), inset 5px 0 15px rgba(255,255,255,0.25), inset -5px -5px 15px rgba(46, 139, 87, 0.3), 0 10px 20px rgba(0,0,0,0.2)';
      case 'clear':
      default:
        return 'inset 0 15px 25px rgba(255,255,255,0.7), inset 5px 0 15px rgba(255,255,255,0.3), inset -5px -5px 15px rgba(0,0,0,0.1), 0 10px 20px rgba(0,0,0,0.2)';
    }
  }

  // Tanzaku Style Helpers
  function getTanzakuBg(color: string): string {
    switch (color) {
      case 'sakura': return '#ffe5ec';
      case 'ocean': return '#e0f2fe';
      case 'bamboo': return '#f0fdf4';
      case 'gold': return '#fef9c3';
      case 'white':
      default:
        return '#fafaf9';
    }
  }

  function getTanzakuBorder(color: string): string {
    switch (color) {
      case 'sakura': return 'rgba(244, 63, 94, 0.3)';
      case 'ocean': return 'rgba(14, 165, 233, 0.3)';
      case 'bamboo': return 'rgba(34, 197, 94, 0.3)';
      case 'gold': return 'rgba(234, 179, 8, 0.3)';
      case 'white':
      default:
        return 'rgba(120, 113, 108, 0.3)';
    }
  }

  function getTanzakuTextColor(color: string): string {
    switch (color) {
      case 'sakura': return '#9f1239';
      case 'ocean': return '#0369a1';
      case 'bamboo': return '#15803d';
      case 'gold': return '#a16207';
      case 'white':
      default:
        return '#292524';
    }
  }

  // Drag and Drop Logic for stickers
  function handleStickerPointerDown(e: PointerEvent, id: string) {
    e.preventDefault();
    e.stopPropagation();
    activeStickerId = id;

    const idx = stickers.findIndex((s: Sticker) => s.id === id);
    if (idx === -1) return;
    const sticker = stickers[idx];

    const bellBody = document.getElementById('furin-bell-body');
    if (!bellBody) return;

    const rect = bellBody.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const startPercentX = sticker.x;
    const startPercentY = sticker.y;

    function handlePointerMove(moveEvent: PointerEvent) {
      const deltaX = moveEvent.clientX - startX;
      const deltaY = moveEvent.clientY - startY;

      // Convert delta px to percentage
      const percentDeltaX = (deltaX / rect.width) * 100;
      const percentDeltaY = (deltaY / rect.height) * 100;

      // Restrict positions to keep stickers nicely within the glass dome
      let newX = Math.max(8, Math.min(92, startPercentX + percentDeltaX));
      let newY = Math.max(15, Math.min(80, startPercentY + percentDeltaY));

      stickers[idx] = {
        ...sticker,
        x: newX,
        y: newY
      };
    }

    function handlePointerUp() {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    }

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  }

  // Sticker adjustments
  function updateActiveSticker(field: 'scale' | 'rotation', value: number) {
    const idx = stickers.findIndex((s: Sticker) => s.id === activeStickerId);
    if (idx !== -1) {
      stickers[idx] = {
        ...stickers[idx],
        [field]: value
      };
    }
  }

  function deleteActiveSticker() {
    if (activeStickerId) {
      stickers = stickers.filter((s: Sticker) => s.id !== activeStickerId);
      activeStickerId = null;
    }
  }

  // Background Wind chime triggers effect
  $effect(() => {
    if (windIntensity === 'none') return;

    let timer: any;

    function scheduleChime() {
      let minDelay = 6000;
      let maxDelay = 12000;
      let intensity = 0.4;

      if (windIntensity === 'gentle') {
        minDelay = 7000;
        maxDelay = 14000;
        intensity = 0.25 + Math.random() * 0.2;
      } else if (windIntensity === 'medium') {
        minDelay = 3500;
        maxDelay = 7000;
        intensity = 0.5 + Math.random() * 0.25;
      } else if (windIntensity === 'strong') {
        minDelay = 1500;
        maxDelay = 3500;
        intensity = 0.75 + Math.random() * 0.25;
      }

      const delay = minDelay + Math.random() * (maxDelay - minDelay);

      timer = setTimeout(() => {
        triggerChime(intensity);
        scheduleChime();
      }, delay);
    }

    // First auto-chime shortly after mounting/changing wind
    const initialDelay = 1500 + Math.random() * 2000;
    timer = setTimeout(() => {
      triggerChime(windIntensity === 'gentle' ? 0.35 : windIntensity === 'medium' ? 0.6 : 0.85);
      scheduleChime();
    }, initialDelay);

    return () => {
      clearTimeout(timer);
    };
  });
</script>

<div class="flex flex-col items-center select-none w-full max-w-[280px]">
  
  <!-- Outer Chime Assembly (Swings as a unit from the top string) -->
  <div class="relative flex flex-col items-center origin-top {swingClass} w-full">
    
    <!-- Top Hanging String -->
    <div class="w-[1.5px] h-6 bg-slate-400/60 shadow-sm relative z-10"></div>
    
    <!-- Glass Bell Body -->
    <div
      role="button"
      tabindex="0"
      id="furin-bell-body"
      class="relative w-44 h-36 flex items-center justify-center cursor-pointer transition-all duration-300 hover:brightness-105 active:scale-98 outline-none border focus-visible:ring-2 focus-visible:ring-indigo-400 -mt-[1px]"
      style="
        border-radius: 50% 50% 16% 16% / 50% 50% 28% 28%;
        background: {getGlassBackground(tint)};
        border-color: {getGlassBorderColor(tint)};
        box-shadow: {getGlassBoxShadow(tint)};
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
      "
      onclick={onBellClick}
      onkeydown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerChime(0.8);
        }
      }}
    >
      <!-- Specular 3D Glass Highlights -->
      <!-- Left upper crescent highlight -->
      <div class="absolute top-3.5 left-5.5 w-12 h-6 bg-white/45 rounded-full blur-[1px] -rotate-[22deg] pointer-events-none"></div>
      <div class="absolute top-4.5 left-7.5 w-6 h-2 bg-white/60 rounded-full blur-[0.5px] -rotate-[22deg] pointer-events-none"></div>
      
      <!-- Right edge highlight -->
      <div class="absolute right-3.5 top-1/4 w-1 h-14 bg-white/25 rounded-full blur-[1px] pointer-events-none"></div>
      
      <!-- Bottom lip highlight -->
      <div class="absolute bottom-2 left-1/4 w-20 h-1 bg-white/20 rounded-full blur-[0.5px] pointer-events-none"></div>

      <!-- Sticker Layer Container (overflow-hidden to wrap stickers nicely on the surface) -->
      <div class="absolute inset-0 overflow-hidden pointer-events-none" style="border-radius: 50% 50% 16% 16% / 50% 50% 28% 28%;">
        {#each stickers as sticker (sticker.id)}
          <button
            type="button"
            class="sticker-btn absolute select-none pointer-events-auto cursor-grab active:cursor-grabbing hover:scale-105 flex items-center justify-center rounded-full p-1 transition-[box-shadow] {activeStickerId === sticker.id ? 'ring-2 ring-indigo-400/80 bg-white/10 shadow-lg' : ''}"
            style="
              left: {sticker.x}%; 
              top: {sticker.y}%; 
              transform: translate(-50%, -50%) scale({sticker.scale}) rotate({sticker.rotation}deg);
              font-size: 2.25rem;
            "
            onpointerdown={(e) => handleStickerPointerDown(e, sticker.id)}
            onclick={(e) => {
              e.stopPropagation();
              activeStickerId = sticker.id;
            }}
          >
            {sticker.emoji}
          </button>
        {/each}
      </div>
    </div>
    
    <!-- Clapper & Tanzaku Secondary Assembly (Swings relative to the bell for realistic physics) -->
    <div 
      class="relative flex flex-col items-center origin-top {swingClass}"
      style="
        animation-delay: -0.4s; 
        animation-duration: {windIntensity === 'strong' ? '1.2s' : windIntensity === 'medium' ? '1.9s' : '3.2s'};
      "
    >
      <!-- Clapper hanging thread (inside bell) -->
      <div class="w-[1.2px] h-6 bg-slate-400/75 relative -mt-[1px]"></div>
      
      <!-- Clapper bead (Zetsu) -->
      <!-- Visual deflection when striking -->
      <div 
        class="w-4 h-4 rounded-full bg-amber-500/85 shadow-md border border-amber-300/35 transition-transform duration-200"
        style="
          transform: translateX({isStriking ? '-14px' : '0px'}) translateY(-4px);
        "
      ></div>
      
      <!-- Tanzaku hanging thread -->
      <div class="w-[1.2px] h-7 bg-slate-400/70 -mt-[3px]"></div>
      
      <!-- Tanzaku (Paper Strip) -->
      <button 
        type="button"
        class="tanzaku-strip relative px-2.5 py-4 w-11 min-h-[115px] max-h-[135px] rounded-[1px] shadow-lg border text-center flex flex-col items-center justify-start cursor-pointer hover:brightness-102 transition-all duration-300 outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
        style="
          background: {getTanzakuBg(tanzakuColor)};
          border-color: {getTanzakuBorder(tanzakuColor)};
          color: {getTanzakuTextColor(tanzakuColor)};
          box-shadow: 0 8px 16px -2px rgba(0, 0, 0, 0.25), inset 0 0 10px rgba(255, 255, 255, 0.1);
        "
        onclick={() => triggerChime(0.5)}
      >
        <!-- Little reinforcement hole at top -->
        <div class="absolute top-1.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-red-600/80 border border-slate-900/40"></div>
        
        <!-- Vertical typography wish text -->
        <div class="writing-vertical text-sm font-medium tracking-[0.2em] font-serif select-none mt-1.5 flex-grow overflow-hidden max-h-[95px]">
          {tanzakuText}
        </div>
      </button>
    </div>
  </div>

  <!-- Sticker Control Overlay (renders if a sticker is active/selected) -->
  {#if activeSticker}
    <div class="mt-8 p-4 bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-xl w-64 shadow-xl z-20 transition-all duration-300">
      <div class="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
        <div class="flex items-center gap-2">
          <span class="text-2xl">{activeSticker.emoji}</span>
          <span class="text-xs font-semibold text-slate-300 uppercase tracking-wider">Sticker Controls</span>
        </div>
        <button 
          type="button" 
          onclick={deleteActiveSticker}
          class="p-1.5 bg-red-950/40 text-red-400 hover:bg-red-900/60 hover:text-red-300 rounded-lg transition-colors border border-red-900/40"
          title="Delete Sticker"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>
      
      <div class="space-y-3">
        <!-- Scale slider -->
        <div>
          <div class="flex justify-between text-[11px] text-slate-400 mb-1">
            <span>Size Scale</span>
            <span>{activeSticker.scale.toFixed(1)}x</span>
          </div>
          <input 
            type="range" 
            min="0.5" 
            max="2.0" 
            step="0.1" 
            value={activeSticker.scale}
            oninput={(e) => updateActiveSticker('scale', parseFloat((e.target as HTMLInputElement).value))}
            class="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-400"
          />
        </div>
        
        <!-- Rotation slider -->
        <div>
          <div class="flex justify-between text-[11px] text-slate-400 mb-1">
            <span>Rotation</span>
            <span>{activeSticker.rotation}°</span>
          </div>
          <input 
            type="range" 
            min="-180" 
            max="180" 
            step="5" 
            value={activeSticker.rotation}
            oninput={(e) => updateActiveSticker('rotation', parseInt((e.target as HTMLInputElement).value, 10))}
            class="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-400"
          />
        </div>
      </div>
      
      <div class="mt-3.5 pt-2 border-t border-slate-800 flex justify-between items-center">
        <span class="text-[9px] text-slate-500 italic">Drag sticker directly to move</span>
        <button 
          type="button" 
          onclick={() => activeStickerId = null}
          class="text-xs font-medium text-indigo-400 hover:text-indigo-300 transition-colors"
        >
          Deselect
        </button>
      </div>
    </div>
  {/if}
</div>
