import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { initMasonry } from '../lib/masonry.ts';
import { initCarousels } from './carousel.ts';
import { initCoverReveal } from './coverReveal.ts';
import { initCtaScale } from './ctaScale.ts';
import { initDrawLines } from './drawLines.ts';
import { initFooterDots } from './footerDots.ts';
import { initGithubDragon } from './githubDragon.ts';
import { initGithubWave } from './githubWave.ts';
import { initHeaderFloat } from './headerFloat.ts';
import { initHeroDots } from './heroDots.ts';
import { initHeroDrift } from './heroDrift.ts';
import { initHeroIntro } from './heroIntro.ts';
import { initHeroMedia } from './heroMedia.ts';
import { initImageLoad } from './imageLoad.ts';
import { initLenis } from './lenis.ts';
import { initMagnetGrid } from './magnetGrid.ts';
import { initMouseTrail } from './mouseTrail.ts';
import { initNavProgress } from './navProgress.ts';
import { initPagedDialog } from './pagedDialog.ts';
import { initPageProgress } from './pageProgress.ts';
import { initProjectStack } from './projectStack.ts';
import { initReveals } from './reveal.ts';
import { initShowreel } from './showreel.ts';
import { initStagger } from './stagger.ts';
import { initTextFill } from './textFill.ts';

gsap.registerPlugin(ScrollTrigger);

/** The matchMedia scope each motion module attaches its effects to. */
export type MotionMatchMedia = gsap.MatchMedia;

declare global {
	interface Window {
		__motionStats?: () => { triggers: number; canvases: number };
	}
}

// Debug hook for the motion e2e checks: confirms teardown leaves no ScrollTriggers or effect canvases.
if (new URLSearchParams(location.search).has('motion-debug')) {
	window.__motionStats = () => ({
		triggers: ScrollTrigger.getAll().length,
		canvases: document.querySelectorAll('canvas[data-trail], canvas[data-dots]').length,
	});
}

let session: {
	stopMasonry: () => void;
	mm: gsap.MatchMedia;
	stopShowreel: () => void;
	stopCarousels: () => void;
	stopExperience: () => void;
	stopAchievements: () => void;
	stopImages: () => void;
} | null = null;

// Each page gets a fresh matchMedia. Reverting it and the showreel/carousel teardown cleans up every effect.
function start() {
	const mm = gsap.matchMedia();
	session = {
		// First: the card layout must be final before ScrollTriggers measure positions.
		stopMasonry: initMasonry(),
		mm,
		stopShowreel: initShowreel(),
		stopCarousels: initCarousels(),
		stopExperience: initPagedDialog('experience'),
		stopAchievements: initPagedDialog('achievement'),
		stopImages: initImageLoad(),
	};
	initHeaderFloat(mm);
	initPageProgress(mm);
	initLenis(mm);
	initReveals(mm);
	initDrawLines(mm);
	initStagger(mm);
	initGithubWave(mm);
	initGithubDragon(mm);
	initCoverReveal(mm);
	initCtaScale(mm);
	initHeroMedia(mm);
	initHeroIntro(mm);
	initHeroDrift(mm);
	initMouseTrail(mm);
	initTextFill(mm);
	initHeroDots(mm);
	initFooterDots(mm);
	initMagnetGrid(mm);
	initProjectStack(mm);
}

function stop() {
	session?.mm.revert();
	session?.stopShowreel();
	session?.stopCarousels();
	session?.stopExperience();
	session?.stopAchievements();
	session?.stopImages();
	session?.stopMasonry();
	session = null;
}

// Listeners are registered once per page load; Astro's ClientRouter fires these per navigation.
document.addEventListener('astro:page-load', start);
document.addEventListener('astro:before-swap', stop);
initNavProgress();
// The accessibility panel changes `data-motion` or `data-a11y-effects`. Modules read them at setup, so a
// restart applies the change live.
document.addEventListener('a11y:motion-change', () => {
	stop();
	start();
});
