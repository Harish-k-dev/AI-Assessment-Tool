'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { cn } from '@/lib/utils';
import './TextType.css';

export interface TextTypeProps {
  as?: React.ElementType;
  text: string | string[];
  typingSpeed?: number;
  initialDelay?: number;
  pauseDuration?: number;
  deletingSpeed?: number;
  deleteMode?: 'backspace' | 'word' | 'clear';
  typeEffect?: 'none' | 'fade' | 'blur' | 'rise';
  mistakes?: number;
  cursorStyle?: 'bar' | 'block' | 'underscore';
  cursorCharacter?: string;
  cursorGlide?: boolean;
  showCursor?: boolean;
  hideCursorWhileTyping?: boolean;
  startOnVisible?: boolean;
  loop?: boolean;
  paused?: boolean;
  variableSpeed?: { min: number; max: number };
  className?: string;
  cursorClassName?: string;
  onSentenceComplete?: (sentence: string, index: number) => void;
}

export function TextType({
  as: Component = 'span',
  text,
  typingSpeed = 55,
  initialDelay = 0,
  pauseDuration = 2200,
  deletingSpeed = 35,
  deleteMode = 'backspace',
  typeEffect = 'fade',
  mistakes = 0,
  cursorStyle = 'bar',
  cursorCharacter,
  cursorGlide = true,
  showCursor = true,
  hideCursorWhileTyping = false,
  startOnVisible = true,
  loop = true,
  paused = false,
  variableSpeed,
  className,
  cursorClassName,
  onSentenceComplete,
}: TextTypeProps) {
  const sentences = useMemo(() => (Array.isArray(text) ? text : [text]), [text]);
  const [displayedText, setDisplayedText] = useState('');
  const [currentCharIndex, setCurrentCharIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);
  const [currentTextIndex, setCurrentTextIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(!startOnVisible);
  const [reducedMotion, setReducedMotion] = useState(false);

  const containerRef = useRef<HTMLElement | null>(null);
  const cursorRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!startOnVisible || !containerRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setIsVisible(true);
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [startOnVisible]);

  useEffect(() => {
    if (!showCursor || !cursorRef.current || reducedMotion) return;
    const el = cursorRef.current;
    gsap.set(el, { opacity: 1 });
    const tween = gsap.to(el, {
      opacity: 0,
      duration: 0.5,
      repeat: -1,
      yoyo: true,
      ease: 'power2.inOut',
    });
    return () => {
      tween.kill();
    };
  }, [showCursor, reducedMotion]);

  useEffect(() => {
    if (!isVisible || reducedMotion || paused || sentences.length === 0) return;

    const currentText = sentences[currentTextIndex] ?? '';
    let timeoutId: ReturnType<typeof setTimeout>;

    const nextDelay = () => {
      if (variableSpeed) {
        const { min, max } = variableSpeed;
        return Math.floor(Math.random() * (max - min + 1)) + min;
      }
      return typingSpeed;
    };

    if (isDeleting) {
      if (displayedText.length === 0) {
        setIsDeleting(false);
        if (currentTextIndex === sentences.length - 1 && !loop) return;
        onSentenceComplete?.(currentText, currentTextIndex);
        setCurrentTextIndex((prev) => (prev + 1) % sentences.length);
        setCurrentCharIndex(0);
        timeoutId = setTimeout(() => {}, pauseDuration / 4);
      } else {
        timeoutId = setTimeout(() => {
          if (deleteMode === 'clear') {
            setDisplayedText('');
          } else if (deleteMode === 'word') {
            const trimmed = displayedText.trimEnd();
            const lastSpace = trimmed.lastIndexOf(' ');
            setDisplayedText(lastSpace === -1 ? '' : trimmed.slice(0, lastSpace + 1));
          } else {
            setDisplayedText((prev) => prev.slice(0, -1));
          }
        }, deletingSpeed);
      }
    } else if (currentCharIndex < currentText.length) {
      const delay = currentCharIndex === 0 && displayedText === '' ? initialDelay + nextDelay() : nextDelay();
      timeoutId = setTimeout(() => {
        const shouldMistake = mistakes > 0 && Math.random() < mistakes / 100;
        if (shouldMistake && currentCharIndex > 0) {
          const chars = 'abcdefghijklmnopqrstuvwxyz';
          const typo = chars[Math.floor(Math.random() * chars.length)];
          setDisplayedText((prev) => prev + typo);
          setTimeout(() => {
            setDisplayedText((prev) => prev.slice(0, -1) + currentText[currentCharIndex]);
            setCurrentCharIndex((prev) => prev + 1);
          }, typingSpeed);
        } else {
          setDisplayedText((prev) => prev + currentText[currentCharIndex]);
          setCurrentCharIndex((prev) => prev + 1);
        }
      }, delay);
    } else if (sentences.length > 1 || loop) {
      if (!loop && currentTextIndex === sentences.length - 1) return;
      timeoutId = setTimeout(() => {
        setIsDeleting(true);
      }, pauseDuration);
    }

    return () => clearTimeout(timeoutId);
  }, [
    isVisible,
    reducedMotion,
    sentences,
    currentTextIndex,
    currentCharIndex,
    displayedText,
    isDeleting,
    typingSpeed,
    deletingSpeed,
    pauseDuration,
    initialDelay,
    deleteMode,
    mistakes,
    loop,
    paused,
    variableSpeed,
    onSentenceComplete,
  ]);

  const staticText = sentences[0] ?? '';
  const isTypingActive =
    !isDeleting && currentCharIndex < (sentences[currentTextIndex]?.length ?? 0);
  const shouldHideCursor = hideCursorWhileTyping && isTypingActive;

  const charAnimClass =
    typeEffect === 'fade'
      ? 'text-type__char--fade'
      : typeEffect === 'blur'
        ? 'text-type__char--blur'
        : typeEffect === 'rise'
          ? 'text-type__char--rise'
          : '';

  const cursorShapeClass =
    cursorCharacter
      ? ''
      : cursorStyle === 'underscore'
        ? 'text-type__cursor--underscore bg-current'
        : cursorStyle === 'block'
          ? 'text-type__cursor--block bg-current'
          : 'text-type__cursor--bar bg-current';

  return (
    <Component ref={containerRef} className={cn('text-type', className)}>
      <span className="sr-only">{staticText}</span>
      <span aria-hidden="true" className="text-type__content">
        {reducedMotion
          ? staticText
          : displayedText.split('').map((ch, idx) => (
              <span key={`${currentTextIndex}-${idx}`} className={cn('text-type__char', charAnimClass)}>
                {ch === ' ' ? '\u00A0' : ch}
              </span>
            ))}
      </span>
      {showCursor && !reducedMotion ? (
        <span
          ref={cursorRef}
          aria-hidden="true"
          className={cn(
            'text-type__cursor',
            cursorShapeClass,
            cursorGlide && 'transition-transform',
            shouldHideCursor && 'text-type__cursor--hidden',
            cursorClassName
          )}
        >
          {cursorCharacter ?? ''}
        </span>
      ) : null}
    </Component>
  );
}
