import html2canvas from 'html2canvas';

/**
 * Utility to wait for all document fonts to be fully loaded.
 * Emojis and web fonts (like Noto Serif KR / Outfit) must be painted by the browser
 * before taking the snapshot to avoid incomplete text rendering.
 */
async function waitForFontsAndAssets(): Promise<void> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch (e) {
      console.warn('Font loading check failed:', e);
    }
  }
  // Yield execution to allow layout engine to paint characters and emojis
  await new Promise((resolve) => setTimeout(resolve, 150));
}

interface GlassStyleSnapshot {
  element: HTMLElement;
  originalBackground: string;
  originalBackdropFilter: string;
  originalWebkitBackdropFilter: string;
  originalBoxShadow: string;
}

/**
 * Downloads a captured image of the wind chime container.
 * 
 * Works around html2canvas limitation: does not render `backdrop-filter: blur` correctly.
 * We temporarily replace backdrop blur with highly reflective radial gradients or 
 * semi-transparent backings and layered inset shadows to simulate the 3D glass appearance,
 * then restore all original styles after capture.
 * 
 * @param elementId The ID of the wind chime container element to capture.
 * @param filename The name of the downloaded file (e.g., 'my-furin.png').
 */
export async function downloadFurin(elementId: string, filename: string): Promise<void> {
  const targetEl = document.getElementById(elementId);
  if (!targetEl) {
    console.error(`Element with id "${elementId}" not found.`);
    return;
  }

  // 1. Wait for fonts and emojis to load
  await waitForFontsAndAssets();

  // 2. Scan and modify styles for backdrop-filter elements
  const glassStylesToRestore: GlassStyleSnapshot[] = [];
  const allElements = [targetEl, ...Array.from(targetEl.querySelectorAll('*'))] as HTMLElement[];

  for (const el of allElements) {
    const style = window.getComputedStyle(el) as any;
    const backdropFilter = style.backdropFilter || style.webkitBackdropFilter;
    const hasBackdropFilter = backdropFilter && backdropFilter !== 'none';
    
    // Detect glass styling elements by class/id name or computed styles
    const isGlassElement = 
      el.classList.contains('glass-panel') || 
      el.classList.contains('glass-panel-dark') || 
      el.classList.contains('glass-bell') ||
      el.id.includes('glass') || 
      el.className.toString().includes('glass') ||
      el.className.toString().includes('bell');

    if (hasBackdropFilter || isGlassElement) {
      const elStyle = el.style as any;
      // Save current state
      glassStylesToRestore.push({
        element: el,
        originalBackground: elStyle.background,
        originalBackdropFilter: elStyle.backdropFilter,
        originalWebkitBackdropFilter: elStyle.webkitBackdropFilter,
        originalBoxShadow: elStyle.boxShadow
      });

      // Override with visual workaround for the capture
      if (el.classList.contains('glass-panel-dark')) {
        // High-opacity dark glass fallback
        elStyle.background = 'rgba(15, 23, 42, 0.9)';
      } else if (el.classList.contains('glass-bell') || el.className.toString().includes('bell')) {
        // Glass bell: highly reflective radial gradient + highlight edges
        elStyle.background = 'radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.65) 0%, rgba(255, 255, 255, 0.25) 50%, rgba(255, 255, 255, 0.45) 100%)';
      } else {
        // Standard glass panel backing
        elStyle.background = 'rgba(255, 255, 255, 0.22)';
      }

      // Disable the backdrop filter since html2canvas creates solid black/opaque blocks or ignores it
      elStyle.backdropFilter = 'none';
      elStyle.webkitBackdropFilter = 'none';

      // Layered shadows for the frosted/glossy border depth
      elStyle.boxShadow = '0 8px 32px 0 rgba(0, 0, 0, 0.35), inset 0 0 0 1px rgba(255, 255, 255, 0.35)';
    }
  }

  try {
    // 3. Render container with html2canvas (DPR scale set to 2 for sharp image output)
    const canvas = await html2canvas(targetEl, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: null, // Transparent background if container has rounded corners or transparent areas
      logging: false,
    });

    // 4. Trigger download in user browser
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = filename.endsWith('.png') ? filename : `${filename}.png`;
    link.href = dataUrl;
    link.click();
  } catch (error) {
    console.error('Failed to capture wind chime image:', error);
  } finally {
    // 5. Restore original styles to the DOM
    for (const item of glassStylesToRestore) {
      const elStyle = item.element.style as any;
      elStyle.background = item.originalBackground;
      elStyle.backdropFilter = item.originalBackdropFilter;
      elStyle.webkitBackdropFilter = item.originalWebkitBackdropFilter;
      elStyle.boxShadow = item.originalBoxShadow;
    }
  }
}
