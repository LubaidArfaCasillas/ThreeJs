import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import anime from 'animejs';

// --- 1. CONFIGURATION & STATE ---
// Warna disesuaikan dengan palette OceanX (2025.oceanx.org)
const CONFIG = {
  themeColorCyan:  0x90e0ef,   // OceanX signature cyan-aqua
  themeColorOcean: 0x004466,   // OceanX deep ocean blue (ganti violet)
  bgColor:         0x000d15    // OceanX background dark navy
};

let productModel = null;

// Target Canvas
const canvas = document.querySelector('#webgl-canvas');

// --- 2. CREATE THREE.JS SCENE, CAMERA, & RENDERER ---
const scene = new THREE.Scene();
// Fog — OceanX dark navy background color
scene.fog = new THREE.FogExp2(CONFIG.bgColor, 0.05);

// Camera Setup - gunakan dimensi actual hero section (50vw x 100vh)
const initW = window.innerWidth * 0.5;
const initH = window.innerHeight;
const camera = new THREE.PerspectiveCamera(45, initW / initH, 0.1, 100);
camera.position.set(0, 0, 6); // Set camera distance to focus on the headset

// Renderer Setup
const renderer = new THREE.WebGLRenderer({
  canvas: canvas,
  antialias: true,
  alpha: true      // Transparent background for CSS gradient overlay
});
renderer.setSize(initW, initH);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.5;

// --- 3. LIGHTING SETUP — OceanX Ocean-Inspired Lighting ---
// Soft ambient — ocean ambient light
const ambientLight = new THREE.AmbientLight(0xd0eaf5, 0.7);
scene.add(ambientLight);

// Key Light — clean white from upper-left
const keyLight = new THREE.DirectionalLight(0xffffff, 2.8);
keyLight.position.set(-5, 5, 4);
scene.add(keyLight);

// Rim Light — OceanX cyan aqua (#90e0ef) from the side
const rimLight = new THREE.DirectionalLight(CONFIG.themeColorCyan, 2.2);
rimLight.position.set(5, -2, 3);
scene.add(rimLight);

// Top/fill light — deep ocean blue instead of violet
const topLight = new THREE.DirectionalLight(CONFIG.themeColorOcean, 1.8);
topLight.position.set(0, 5, 0);
scene.add(topLight);

// --- 4. LOAD APPLE VISION PRO MODEL ---
const loader = new GLTFLoader();

// Load the glb file from the public directory
loader.load(
  '/apple-vision-pro.glb',
  (gltf) => {
    productModel = gltf.scene;

    // Adjust scale and initial orientation based on standard Apple Vision Pro model dimensions
    productModel.scale.set(1.5, 1.5, 1.5);
    
    // Position centered in the canvas
    productModel.position.set(0, -0.3, 0);
    productModel.rotation.set(0.1, -0.6, 0);

    scene.add(productModel);

    // Dynamic layout check once model is ready
    checkMobileLayout();

    // Trigger page animations and fade out loader
    hideLoaderAndTriggerAnims();
  },
  (xhr) => {
    // Progress calculation
    if (xhr.total > 0) {
      const percent = Math.round((xhr.loaded / xhr.total) * 100);
      const loaderText = document.querySelector('.loader-container p');
      if (loaderText) {
        loaderText.textContent = `Loading 3D Model: ${percent}%`;
      }
    }
  },
  (error) => {
    console.error('Error loading Apple Vision Pro GLTF model:', error);
    // Fallback to show page if loading fails
    hideLoaderAndTriggerAnims();
  }
);

// Function to handle loading completion
function hideLoaderAndTriggerAnims() {
  const loaderEl = document.getElementById('loader');
  
  // Fade out loader
  anime({
    targets: loaderEl,
    opacity: 0,
    duration: 600,
    easing: 'easeInOutQuad',
    complete: () => {
      loaderEl.style.display = 'none';
    }
  });

  // Stagger entry animations for layout elements
  anime({
    targets: '.animate-el',
    translateY: [40, 0],
    opacity: [0, 1],
    delay: anime.stagger(150, { start: 200 }),
    duration: 1000,
    easing: 'easeOutQuart'
  });
}

// --- 5. INTERACTORS & ORBIT CONTROLS ---
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.enableZoom = true;
controls.enablePan = false;
controls.minDistance = 2.5;
controls.maxDistance = 10;
controls.target.set(0, -0.3, 0); // Focus on product position

// Responsive window resizing - canvas adalah 50% lebar dan 100% tinggi hero section
window.addEventListener('resize', () => {
  const width = window.innerWidth * 0.5;
  const height = window.innerHeight;

  // Update camera aspect
  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  // Update renderer size
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

// Adjust layout dynamically for desktop/mobile
function checkMobileLayout() {
  const isMobile = window.innerWidth < 900;
  const targetY = isMobile ? 0.4 : -0.3; // Center-aligned vertically (slightly higher on mobile)

  if (productModel) {
    productModel.position.set(0, targetY, 0);
  }
  controls.target.set(0, targetY, 0);
}
window.addEventListener('resize', checkMobileLayout);

// --- 6. MICRO-INTERACTIONS ---

// Button hovers
const buttons = document.querySelectorAll('button');
buttons.forEach(btn => {
  btn.addEventListener('mouseenter', () => {
    anime({
      targets: btn,
      scale: 1.05,
      duration: 300,
      easing: 'easeOutCubic'
    });
  });
  btn.addEventListener('mouseleave', () => {
    anime({
      targets: btn,
      scale: 1.0,
      duration: 300,
      easing: 'easeOutCubic'
    });
  });
});

// --- 7. ANIMATION LOOP ---
const clock = new THREE.Clock();

const tick = () => {
  const elapsedTime = clock.getElapsedTime();

  if (productModel) {
    // Slow auto-rotation
    productModel.rotation.y += 0.002;
    
    // Smooth floating height
    const baseMobileY = window.innerWidth < 900 ? 0.4 : -0.3;
    productModel.position.y = baseMobileY + Math.sin(elapsedTime * 1.5) * 0.08;
  }

  // Update controls
  controls.update();

  // Render Scene
  renderer.render(scene, camera);

  // Repeat frame request
  window.requestAnimationFrame(tick);
};

tick();

// --- 8. SCROLL REVEAL ---
// Canvas sudah di dalam hero-section, scroll behavior ditangani otomatis oleh browser


// Stagger delay untuk detail cards
const detailCards = document.querySelectorAll('.detail-card');
const ctaSection = document.querySelector('.cta-section');

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target); // Hanya animasi sekali
      }
    });
  },
  { threshold: 0.15 }
);

// Tambah stagger delay ke setiap detail card
detailCards.forEach((card, index) => {
  card.style.transitionDelay = `${index * 100}ms`;
  card.style.transition = `opacity 0.6s ease ${index * 100}ms, transform 0.6s ease ${index * 100}ms, border-color 0.4s, background 0.4s, transform 0.4s`;
  revealObserver.observe(card);
});

// Observe CTA section
if (ctaSection) {
  revealObserver.observe(ctaSection);
}

// Scroll tombol "Explore 3D Model" di CTA section juga spin model
document.querySelectorAll('.btn-cta').forEach(btn => {
  btn.addEventListener('click', () => {
    if (productModel) {
      anime({
        targets: productModel.rotation,
        y: productModel.rotation.y + Math.PI * 2,
        duration: 2000,
        easing: 'easeOutQuint'
      });
    }
    // Scroll ke atas untuk lihat model
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
});
