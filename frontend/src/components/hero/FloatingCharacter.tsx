import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { MouseEvent } from 'react';
import { cn } from '../../utils/cn';

type FloatingCharacterProps = {
  src: string;
  className?: string;
  videoClassName?: string;
  depth?: number;
  delay?: number;
  scale?: number;
};

export function FloatingCharacter({
  src,
  className,
  videoClassName,
  depth = 1,
  delay = 0,
  scale = 1,
}: FloatingCharacterProps) {
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 70, damping: 22, mass: 0.7 });
  const smoothY = useSpring(pointerY, { stiffness: 70, damping: 22, mass: 0.7 });
  const translateX = useTransform(smoothX, [-0.5, 0.5], [-16 * depth, 16 * depth]);
  const translateY = useTransform(smoothY, [-0.5, 0.5], [-10 * depth, 10 * depth]);
  const rotate = useTransform(smoothX, [-0.5, 0.5], [-2.5 * depth, 2.5 * depth]);

  function handleMouseMove(event: MouseEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    pointerX.set((event.clientX - rect.left) / rect.width - 0.5);
    pointerY.set((event.clientY - rect.top) / rect.height - 0.5);
  }

  function handleMouseLeave() {
    pointerX.set(0);
    pointerY.set(0);
  }

  return (
    <motion.div
      className={cn('relative isolate aspect-square w-full max-w-[210px]', className)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ x: translateX, y: translateY, rotate, scale }}
    >
      <motion.div
        className="relative h-full w-full"
        animate={{ y: [0, -10, 0], rotate: [0, 1.2, 0] }}
        transition={{
          duration: 5.8,
          delay,
          ease: [0.22, 1, 0.36, 1],
          repeat: Infinity,
          repeatType: 'mirror',
        }}
      >
        <div className="pointer-events-none absolute inset-x-[18%] bottom-[6%] h-8 rounded-full bg-black/20 blur-xl" />
        <div className="pointer-events-none absolute inset-[14%] rounded-full bg-white/55 blur-3xl" />
        <video
          className={cn('relative z-10 h-full w-full object-contain drop-shadow-[0_24px_34px_rgba(17,17,17,0.22)]', videoClassName)}
          src={src}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
        />
      </motion.div>
    </motion.div>
  );
}
