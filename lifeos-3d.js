
/* =========================================
   LIFEOS — CENTRAL 3D SCULPTURE
   Three.js + GSAP ScrollTrigger + Lenis
========================================= */

import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

document.addEventListener("DOMContentLoaded", () => {

    const container = document.getElementById("lifeos3dScene");
    const appMain = document.querySelector(".app-main");

    if (!container || !appMain) {
        console.warn("LifeOS 3D scene container not found.");
        return;
    }

    /* =====================================
       1. STYLES AND LAYER POSITIONING
    ===================================== */

    const style = document.createElement("style");

    style.textContent = `
        .app-main {
            position: relative;
            isolation: isolate;
        }

        #lifeos3dScene {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            min-height: 100%;
            overflow: hidden;
            pointer-events: none;
            z-index: 0;
        }

        #lifeos3dScene canvas {
            display: block;
            width: 100%;
            height: 100%;
        }

        .app-main > .app-page {
            position: relative;
            z-index: 2;
        }

        .app-main > .left-sculpture {
            pointer-events: none;
        }

        @media (max-width: 700px) {
            #lifeos3dScene {
                opacity: 0.65;
            }
        }

        @media (prefers-reduced-motion: reduce) {
            #lifeos3dScene {
                opacity: 0.4;
            }
        }
    `;

    document.head.appendChild(style);

    /* =====================================
       2. THREE.JS SCENE
    ===================================== */

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
        38,
        1,
        0.1,
        100
    );

    camera.position.set(0, 0, 7.5);

    const renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: window.devicePixelRatio < 2
    });

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, 1.5)
    );

    renderer.setSize(
        container.clientWidth,
        container.clientHeight
    );

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    container.appendChild(renderer.domElement);

    /* =====================================
       3. LIGHTING
    ===================================== */

    const ambientLight = new THREE.AmbientLight(
        0xffffff,
        1.8
    );

    scene.add(ambientLight);

    const mainLight = new THREE.DirectionalLight(
        0xffffff,
        3
    );

    mainLight.position.set(3, 4, 5);
    scene.add(mainLight);

    const softLight = new THREE.PointLight(
        0xdcecff,
        22,
        12
    );

    softLight.position.set(-3, 1, 3);
    scene.add(softLight);

    const backLight = new THREE.PointLight(
        0xffffff,
        16,
        12
    );

    backLight.position.set(2, -3, -3);
    scene.add(backLight);

    /* =====================================
       4. CENTRAL SCULPTURE GROUP
    ===================================== */

    const sculpture = new THREE.Group();

    scene.add(sculpture);

    /* Main twisted form */

    const knotGeometry = new THREE.TorusKnotGeometry(
        1.15,
        0.34,
        144,
        20,
        2,
        3
    );

    const knotMaterial = new THREE.MeshPhysicalMaterial({
        color: 0xdceaf5,
        metalness: 0.32,
        roughness: 0.19,
        clearcoat: 1,
        clearcoatRoughness: 0.12,
        iridescence: 0.8,
        iridescenceIOR: 1.5,
        iridescenceThicknessRange: [100, 500]
    });

    const mainKnot = new THREE.Mesh(
        knotGeometry,
        knotMaterial
    );

    sculpture.add(mainKnot);

    /* Inner flowing ring */

    const ringGeometry = new THREE.TorusGeometry(
        1.65,
        0.025,
        8,
        120
    );

    const ringMaterial = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        metalness: 0.5,
        roughness: 0.2,
        transparent: true,
        opacity: 0.8
    });

    const ringOne = new THREE.Mesh(
        ringGeometry,
        ringMaterial
    );

    ringOne.rotation.set(1.1, 0.4, 0.5);
    sculpture.add(ringOne);

    /* Second delicate ring */

    const ringTwo = new THREE.Mesh(
        ringGeometry.clone(),
        ringMaterial.clone()
    );

    ringTwo.scale.set(0.82, 0.82, 0.82);
    ringTwo.rotation.set(-0.8, 0.7, 1.2);

    sculpture.add(ringTwo);

    /* =====================================
       5. SMALL DETAIL PARTICLES
    ===================================== */

    const particleGeometry = new THREE.BufferGeometry();

    const particlePositions = [];

    for (let i = 0; i < 45; i++) {

        const x = (Math.random() - 0.5) * 4.5;
        const y = (Math.random() - 0.5) * 4.5;
        const z = (Math.random() - 0.5) * 2;

        particlePositions.push(x, y, z);
    }

    particleGeometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(
            particlePositions,
            3
        )
    );

    const particleMaterial = new THREE.PointsMaterial({
        color: 0xffffff,
        size: 0.025,
        transparent: true,
        opacity: 0.65,
        sizeAttenuation: true
    });

    const particles = new THREE.Points(
        particleGeometry,
        particleMaterial
    );

    sculpture.add(particles);

    /* =====================================
       6. POSITION AND SIZE
    ===================================== */

    function updateLayout() {

        const width = container.clientWidth;
        const height = container.clientHeight;

        if (!width || !height) return;

        camera.aspect = width / height;
        camera.updateProjectionMatrix();

        renderer.setSize(width, height);

        if (width > 1000) {
            sculpture.position.set(1.35, 0.15, 0);
            sculpture.scale.setScalar(1.05);
        } else if (width > 600) {
            sculpture.position.set(0.75, 0.1, 0);
            sculpture.scale.setScalar(0.82);
        } else {
            sculpture.position.set(0.15, 0.1, 0);
            sculpture.scale.setScalar(0.65);
        }
    }

    updateLayout();

    window.addEventListener("resize", updateLayout);

    /* =====================================
       7. ESSENCE AND PULSE THEMES
    ===================================== */

    function updateTheme() {

        const isPulse =
            document.body.classList.contains("pulse-theme");

        if (isPulse) {

            knotMaterial.color.set("#D9A7C0");
            knotMaterial.iridescence = 0.85;

            ringMaterial.color.set("#FFF0F6");
            ringTwo.material.color.set("#D9A7C0");

            softLight.color.set("#E8B6CE");

            particleMaterial.color.set("#D9A7C0");

        } else {

            knotMaterial.color.set("#C8DDED");
            knotMaterial.iridescence = 0.8;

            ringMaterial.color.set("#FFFFFF");
            ringTwo.material.color.set("#B8D0E3");

            softLight.color.set("#C5DDF0");

            particleMaterial.color.set("#DCEAF5");
        }

    }

    updateTheme();

    const themeObserver = new MutationObserver(updateTheme);

    themeObserver.observe(document.body, {
        attributes: true,
        attributeFilter: ["class"]
    });

    /* =====================================
       8. SCROLL-BASED ROTATION
    ===================================== */

    let targetRotationX = 0;
    let targetRotationY = 0;

    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;

    if (gsap && ScrollTrigger) {

        gsap.registerPlugin(ScrollTrigger);

        ScrollTrigger.create({

            trigger: document.documentElement,

            start: "top top",

            end: () =>
                "+=" + Math.max(
                    1,
                    document.documentElement.scrollHeight -
                    window.innerHeight
                ),

            scrub: 1,

            onUpdate: (self) => {

                targetRotationY =
                    self.progress * Math.PI * 2;

                targetRotationX =
                    self.progress * Math.PI * 1.1;

            }

        });

        /*
          Refresh scroll measurements when
          LifeOS switches between sections.
        */

        const pageObserver = new MutationObserver(() => {

            setTimeout(() => {
                ScrollTrigger.refresh();
            }, 150);

        });

        document.querySelectorAll(".app-page").forEach(page => {

            pageObserver.observe(page, {
                attributes: true,
                attributeFilter: ["class"]
            });

        });

        window.addEventListener("resize", () => {
            ScrollTrigger.refresh();
        });

    } else {

        console.warn(
            "GSAP or ScrollTrigger could not be loaded."
        );

    }

    /* =====================================
       9. OPTIONAL LENIS SMOOTH SCROLL
    ===================================== */

    let lenisInstance = null;

    async function setupLenis() {

        if (!gsap || !ScrollTrigger) return;

        try {

            const module = await import(
                "https://cdn.jsdelivr.net/npm/lenis@1.3.17/+esm"
            );

            const Lenis = module.default;

            lenisInstance = new Lenis({
                autoRaf: false,
                smoothWheel: true,
                lerp: 0.08,
                wheelMultiplier: 0.85
            });

            lenisInstance.on("scroll", () => {
                ScrollTrigger.update();
            });

            gsap.ticker.add((time) => {
                lenisInstance.raf(time * 1000);
            });

            gsap.ticker.lagSmoothing(0);

        } catch (error) {

            console.warn(
                "Lenis could not load. Native scrolling will continue.",
                error
            );

        }

    }

    setupLenis();

    /* =====================================
       10. IDLE ANIMATION
    ===================================== */

    let animationFrame;

    const clock = new THREE.Clock();

    function animate() {

        animationFrame = requestAnimationFrame(animate);

        const elapsed = clock.getElapsedTime();

        /* Gentle floating movement */

        sculpture.position.y +=
            (Math.sin(elapsed * 0.55) * 0.08 -
            (sculpture.position.y -
            (window.innerWidth > 1000 ? 0.15 : 0.1))) * 0.025;

        /* Continuous rotation */

        sculpture.rotation.y +=
            (targetRotationY + elapsed * 0.12 -
            sculpture.rotation.y) * 0.018;

        sculpture.rotation.x +=
            (targetRotationX +
            Math.sin(elapsed * 0.35) * 0.08 -
            sculpture.rotation.x) * 0.018;

        ringOne.rotation.z += 0.0015;
        ringTwo.rotation.x -= 0.001;

        particles.rotation.y += 0.0005;

        renderer.render(scene, camera);

    }

    animate();

    /* =====================================
       11. CLEANUP
    ===================================== */

    window.addEventListener("beforeunload", () => {

        cancelAnimationFrame(animationFrame);

        if (lenisInstance) {
            lenisInstance.destroy();
        }

        themeObserver.disconnect();

        renderer.dispose();

        knotGeometry.dispose();
        knotMaterial.dispose();
        ringGeometry.dispose();
        ringMaterial.dispose();
        particleGeometry.dispose();
        particleMaterial.dispose();

    });

    console.log("LifeOS 3D sculpture initialized.");

});
