import React, { useState, useEffect, useRef } from "react";
import { Loader2, ArrowRight } from "lucide-react";

import { motion, AnimatePresence } from "framer-motion";
import { User } from '../../types';
import { apiGoogleLogin } from '../../apiService';



import { useGoogleLogin } from '@react-oauth/google';

interface AnimatedLoginPageProps {
    onLogin: (user: User, token: string) => void;
    onNavigateHome?: () => void;
}

const FlickeringGrid = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        let animationFrameId: number;
        const dots: { baseX: number; currentX: number; baseY: number; opacity: number; speed: number; maxOpacity: number; entranceSpeed: number }[] = [];
        const gap = 36; // Distance between dots
        const size = 3.0;
        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        let mouseX = window.innerWidth / 2;
        let mouseY = window.innerHeight / 2;
        let isMouseMoving = false;
        let rafPending = false;

        const scheduleFrame = () => {
            if (!rafPending && !prefersReducedMotion && !document.hidden) {
                rafPending = true;
                animationFrameId = requestAnimationFrame(draw);
            }
        };

        const handleMouseMove = (e: MouseEvent) => {
            mouseX = e.clientX;
            mouseY = e.clientY;
            isMouseMoving = true;
            scheduleFrame();
        };

        const handleMouseLeave = () => {
            isMouseMoving = false;
        };

        window.addEventListener("mousemove", handleMouseMove);
        document.body.addEventListener("mouseleave", handleMouseLeave);

        const resize = () => {
            // Setup canvas for high DPI displays to prevent blurriness
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = window.innerWidth * dpr;
            canvas.height = window.innerHeight * dpr;
            canvas.style.width = `${window.innerWidth}px`;
            canvas.style.height = `${window.innerHeight}px`;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            initDots();
        };

        const initDots = () => {
            dots.length = 0;
            const cols = Math.floor(window.innerWidth / gap) + 4;
            const rows = Math.floor(window.innerHeight / gap) + 4;
            const screenCenter = window.innerWidth / 2;
            for (let i = -2; i <= cols; i++) {
                for (let j = -2; j <= rows; j++) {
                    // Create a more dynamic range: most dots are dim, some are bright
                    const isBright = Math.random() > 0.85;
                    const bX = i * gap;
                    const startOffset = Math.random() * 800 + 200;
                    dots.push({
                        baseX: bX,
                        currentX: bX < screenCenter ? -startOffset : window.innerWidth + startOffset,
                        baseY: j * gap,
                        opacity: Math.random() * (isBright ? 0.8 : 0.1),
                        speed: (Math.random() * 0.01 + 0.005) * (Math.random() > 0.5 ? 1 : -1),
                        maxOpacity: isBright ? (Math.random() * 0.5 + 0.3) : (Math.random() * 0.15 + 0.05),
                        entranceSpeed: Math.random() * 0.04 + 0.015 // Slightly faster sweep
                    });
                }
            }
        };

        const draw = () => {
            rafPending = false;
            ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
            ctx.fillStyle = "#ffffff";

            // Parallax offset based on mouse
            const centerX = window.innerWidth / 2;
            const centerY = window.innerHeight / 2;
            // Only apply strong parallax if mouse is over the page
            const targetOffsetX = isMouseMoving ? (mouseX - centerX) * 0.05 : 0;
            const targetOffsetY = isMouseMoving ? (mouseY - centerY) * 0.05 : 0;

            let anyEntering = false;
            for (const dot of dots) {
                dot.opacity += dot.speed;
                // Reverse direction when hitting limits
                if (dot.opacity >= dot.maxOpacity) {
                    dot.opacity = dot.maxOpacity;
                    dot.speed *= -1;
                } else if (dot.opacity <= 0.02) {
                    dot.opacity = 0.02;
                    dot.speed *= -1;
                }

                // Entrance flow animation
                dot.currentX += (dot.baseX - dot.currentX) * dot.entranceSpeed;
                const isEntering = Math.abs(dot.baseX - dot.currentX) > 5;
                if (isEntering) anyEntering = true;

                const x = dot.currentX - targetOffsetX;
                const y = dot.baseY - targetOffsetY;

                let renderOpacity = dot.opacity;
                if (isEntering) {
                    // Make them glow brightly while flying in so they are very visible
                    renderOpacity = Math.min(1, renderOpacity + 0.8);
                }
                let renderX = x;
                let renderY = y;

                if (isMouseMoving) {
                    const dx = x - mouseX;
                    const dy = y - mouseY;
                    const distance = Math.sqrt(dx * dx + dy * dy);
                    const interactionRadius = 180;

                    if (distance < interactionRadius) {
                        const normalizedDist = distance / interactionRadius;
                        // Glow brighter when near mouse
                        renderOpacity = Math.min(1, renderOpacity + (1 - normalizedDist) * 1.2);

                        // Pull dots slightly towards mouse to create "folding sheet" deformation
                        const pullStrength = 18 * Math.pow(1 - normalizedDist, 2);
                        if (distance > 0) {
                            renderX -= (dx / distance) * pullStrength;
                            renderY -= (dy / distance) * pullStrength;
                        }
                    }
                }

                ctx.globalAlpha = renderOpacity;
                ctx.fillRect(renderX, renderY, size, size);
            }
            if (!prefersReducedMotion && !document.hidden && (anyEntering || isMouseMoving)) {
                scheduleFrame();
            }
        };

        const handleVisibilityChange = () => {
            if (!document.hidden && !prefersReducedMotion) {
                scheduleFrame();
            }
        };

        window.addEventListener("resize", resize);
        document.addEventListener("visibilitychange", handleVisibilityChange);
        resize();
        draw();

        return () => {
            window.removeEventListener("resize", resize);
            document.removeEventListener("visibilitychange", handleVisibilityChange);
            window.removeEventListener("mousemove", handleMouseMove);
            document.body.removeEventListener("mouseleave", handleMouseLeave);
            cancelAnimationFrame(animationFrameId);
        };
    }, []);

    return (
        <div className="absolute inset-0 z-0 h-full w-full bg-background overflow-hidden">
            <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
            {/* Soft radial glow in the center */}
            <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{ background: 'radial-gradient(circle 420px at 50% 50%, rgba(255,255,255,0.06) 0%, transparent 70%)' }}
            />
            {/* Gradients to fade out edges like the original image */}
            <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-r from-background via-transparent to-background pointer-events-none" />
        </div>
    );
};

function AnimatedLoginPage({ onLogin, onNavigateHome }: AnimatedLoginPageProps) {
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const loginWithGoogle = useGoogleLogin({
        flow: 'implicit',
        onSuccess: async (tokenResponse) => {
            setError('');
            setIsLoading(true);
            try {
                // Pass the Access Token directly to our matching verified backend route
                const data = await apiGoogleLogin(tokenResponse.access_token);
                setIsLoading(false);
                onLogin(data.user, data.token);
            } catch (err: any) {
                setError(err.message || 'Google authentication failed');
                setIsLoading(false);
            }
        },
        onError: () => {
            setError('Google Sign-In Failed. Please try again.');
            setIsLoading(false);
        },
        onNonOAuthError: () => {
            setIsLoading(false);
        },
    });

    const handleGoogleLogin = () => {
        setError('');
        setIsLoading(true);
        loginWithGoogle();
    };

    return (
        <div className="flex w-full min-h-screen items-center justify-center bg-background text-white relative overflow-hidden font-sans">
            <FlickeringGrid />

            {/* Floating Nav */}
            <motion.nav
                initial={{ y: -50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className="absolute top-8 left-1/2 -translate-x-1/2 flex items-center gap-4 px-2 py-1.5 border border-white/10 rounded-full bg-card/85 backdrop-blur-xl z-20 shadow-2xl"
            >
                <button
                    type="button"
                    onClick={onNavigateHome}
                    className="flex items-center gap-2 min-h-[44px] cursor-pointer px-4 text-sm text-slate-200 hover:text-white transition-colors rounded-full"
                >
                    <ArrowRight className="w-4 h-4 rotate-180" />
                    <span>Go to landing page</span>
                </button>
            </motion.nav>

            <main className="relative z-10 w-full max-w-[360px] px-4">
                <AnimatePresence mode="wait">
                    <motion.div
                        key="login"
                        initial={{ opacity: 0, scale: 0.95, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: -10 }}
                        transition={{ duration: 0.4, ease: "easeOut" }}
                        className="flex flex-col w-full"
                    >
                        {/* Header Section */}
                        <div className="text-center mb-8">
                            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mb-2 leading-tight">
                                Eventify Pro
                            </h1>
                            <p className="text-white/50 text-lg font-light">
                                Campus Access
                            </p>
                        </div>

                        {/* SSO Button */}
                        <button
                            type="button"
                            onClick={handleGoogleLogin}
                            disabled={isLoading}
                            className="w-full h-[46px] flex items-center justify-center gap-3 bg-card border border-white/15 rounded-full text-slate-100 font-medium hover:bg-white/[0.08] hover:border-white/25 transition-all group cursor-pointer"
                        >
                            {isLoading ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                            ) : (
                                <>
                                    <svg aria-hidden="true" className="w-4 h-4 opacity-80 group-hover:opacity-100 transition-opacity" viewBox="0 0 24 24">
                                        <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
                                        <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                        <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                                        <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                                    </svg>
                                    <span className="text-[14px]">Sign in with Google</span>
                                </>
                            )}
                        </button>

                        {error && (
                            <motion.div role="alert" initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="text-[13px] text-red-400 text-center px-4 mt-4">{error}</motion.div>
                        )}

                        <div className="mt-12 text-center">
                            <p className="text-xs text-slate-400 leading-relaxed max-w-[320px] mx-auto">
                                By signing in, you agree to the Eventify Pro Terms of Service and Privacy Policy.
                            </p>
                        </div>

                        <div className="mt-16 text-center">
                            <p className="text-sm font-medium italic text-slate-400 max-w-[280px] mx-auto">
                                "Ideas are easy. Implementation is hard. Gather your people and make it happen."
                            </p>
                        </div>
                    </motion.div>
                </AnimatePresence>
            </main>
        </div>
    );
}

export { AnimatedLoginPage };
