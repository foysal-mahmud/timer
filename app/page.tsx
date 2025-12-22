'use client';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { Home, RotateCcw, Play, Pause, ArrowLeft, X, Linkedin, Github } from 'lucide-react';

const MotionLink = motion(Link);

// Audio file path for timer completion alarm
// Replace this path with your audio file location (e.g., '/audio/alarm.mp3')
const ALARM_AUDIO_PATH = '/audio/alarm.mp3';

const PRESET_TIMES = [
  { label: '15 min', minutes: 15 },
  { label: '20 min', minutes: 20 },
  { label: '30 min', minutes: 30 },
  { label: '45 min', minutes: 45 },
  { label: '60 min', minutes: 60 },
  { label: '90 min', minutes: 90 },
];

const GRADIENT_COLORS = [
  'from-orange-500/20 via-orange-400/20 to-red-500/20', // Hours - Orange
  'from-purple-500/20 via-violet-500/20 to-fuchsia-500/20', // Minutes - Purple
  'from-teal-500/20 via-cyan-500/20 to-emerald-500/20', // Seconds - Teal
  'from-indigo-500/20 via-blue-500/20 to-purple-500/20',
  'from-yellow-500/20 via-orange-500/20 to-red-500/20',
  'from-green-500/20 via-emerald-500/20 to-teal-500/20',
];

interface TimeDisplay {
  hours: string;
  minutes: string;
  seconds: string;
}

function formatTime(totalSeconds: number): TimeDisplay {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  
  return {
    hours: hours.toString().padStart(2, '0'),
    minutes: minutes.toString().padStart(2, '0'),
    seconds: seconds.toString().padStart(2, '0'),
  };
}

function DigitCard({ 
  digit, 
  index, 
  isAlarm, 
  groupType 
}: { 
  digit: string; 
  index: number;
  isAlarm: boolean;
  groupType: 'hours' | 'minutes' | 'seconds';
}) {
  // Use same gradient for both digits in the same group
  const getGradientIndex = () => {
    if (groupType === 'hours') return 0; // Both hour digits use first gradient (orange/red)
    if (groupType === 'minutes') return 1; // Both minute digits use second gradient (purple/violet/fuchsia)
    return 2; // Both second digits use third gradient (teal/cyan/emerald)
  };

  return (
    <motion.div
      key={`${digit}-${index}`}
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ 
        scale: 1, 
        opacity: 1,
      }}
      transition={{ 
        duration: 0.2,
      }}
      className={`
        relative w-14 h-16 sm:w-20 sm:h-24 md:w-24 md:h-28 lg:w-32 lg:h-36 xl:w-40 xl:h-44
        rounded-lg sm:rounded-xl md:rounded-2xl backdrop-blur-md overflow-hidden
        bg-gradient-to-br ${GRADIENT_COLORS[getGradientIndex()]}
        border-2 ${isAlarm ? 'border-red-500' : 'border-white/30 dark:border-gray-600/30'}
        flex items-center justify-center
        shadow-2xl
      `}
    >
      <motion.span 
        animate={isAlarm ? {
          opacity: [1, 0.3, 1],
        } : {}}
        transition={{ 
          duration: 1,
          repeat: isAlarm ? Infinity : 0,
          repeatType: 'reverse' as const
        }}
        className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-bold text-gray-900 dark:text-white"
      >
        {digit}
      </motion.span>
      {isAlarm && (
        <motion.div
          className="absolute inset-[2px] border-4 border-red-500"
          style={{
            borderRadius: 'inherit',
          }}
          animate={{
            boxShadow: [
              '0 0 0 0 rgba(239, 68, 68, 0.7)',
              '0 0 0 10px rgba(239, 68, 68, 0)',
              '0 0 0 0 rgba(239, 68, 68, 0)',
            ],
          }}
          transition={{
            duration: 1.5,
            repeat: Infinity,
            ease: 'easeOut',
          }}
        />
      )}
    </motion.div>
  );
}

function Colon({ isBlinking }: { isBlinking: boolean }) {
  return (
    <motion.span
      animate={{ opacity: isBlinking ? 1 : 0.3 }}
      transition={{ duration: 0.5, repeat: Infinity, repeatType: 'reverse' }}
      className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-bold text-gray-900 dark:text-white mx-1 sm:mx-2"
    >
      :
    </motion.span>
  );
}

export default function TimerPage() {
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [selectedPreset, setSelectedPreset] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Handle client-side mounting and load from localStorage
  useEffect(() => {
    setMounted(true);
    const savedTimer = localStorage.getItem('timerState');
    if (savedTimer) {
      try {
        const parsed = JSON.parse(savedTimer);
        const now = Date.now();
        const elapsed = Math.floor((now - parsed.timestamp) / 1000);
        
        if (parsed.isRunning && parsed.timeLeft > 0) {
          const newTimeLeft = Math.max(0, parsed.timeLeft - elapsed);
          if (newTimeLeft > 0) {
            setTimeLeft(newTimeLeft);
            setIsRunning(true);
            setSelectedPreset(parsed.selectedPreset);
            setIsFinished(false);
          } else {
            setIsFinished(true);
            setIsRunning(false);
            localStorage.removeItem('timerState');
          }
        } else if (parsed.timeLeft !== null) {
          setTimeLeft(parsed.timeLeft);
          setIsRunning(false);
          setSelectedPreset(parsed.selectedPreset);
          setIsFinished(parsed.isFinished || false);
        }
      } catch (e) {
        console.error('Error loading timer state:', e);
      }
    }
  }, []);

  // Save timer state to localStorage whenever it changes
  useEffect(() => {
    if (mounted && timeLeft !== null) {
      const timerState = {
        timeLeft,
        isRunning,
        isFinished,
        selectedPreset,
        timestamp: Date.now(),
      };
      localStorage.setItem('timerState', JSON.stringify(timerState));
    } else if (mounted && timeLeft === null && !isFinished) {
      localStorage.removeItem('timerState');
    }
  }, [timeLeft, isRunning, isFinished, selectedPreset, mounted]);

  // Update current time every second
  useEffect(() => {
    if (!mounted) return;
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, [mounted]);

  const timeDisplay = timeLeft !== null ? formatTime(timeLeft) : null;
  const isAlarm = timeLeft !== null && timeLeft <= 60 && timeLeft > 0; // Last 1 minute

  // Update document title with timer countdown
  useEffect(() => {
    if (timeDisplay && isRunning && timeLeft !== null && timeLeft > 0) {
      document.title = `${timeDisplay.hours}:${timeDisplay.minutes}:${timeDisplay.seconds} - Focus Timer`;
    } else if (timeLeft === null || !isRunning) {
      document.title = 'Focus Timer - Study Session Timer';
    } else if (isFinished) {
      document.title = '⏰ Finished! - Focus Timer';
    }
  }, [timeDisplay, isRunning, timeLeft, isFinished]);

  // Timer countdown
  useEffect(() => {
    // Clear any existing interval first
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (timeLeft === null || !isRunning) return;

    if (timeLeft <= 0) {
      setIsRunning(false);
      setIsFinished(true);
      localStorage.removeItem('timerState');
      return;
    }

    intervalRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev === null || prev <= 1) {
          setIsRunning(false);
          setIsFinished(true);
          localStorage.removeItem('timerState');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isRunning]); // Only depend on isRunning, not timeLeft

  // Play alarm sound when timer finishes
  useEffect(() => {
    if (isFinished && mounted) {
      const audio = new Audio(ALARM_AUDIO_PATH);
      audio.volume = 0.7; // Set volume to 70%
      audioRef.current = audio;
      audio.play().catch((error) => {
        console.error('Error playing alarm sound:', error);
        // Silently fail if audio can't play (e.g., user hasn't interacted with page)
      });
    } else {
      // Stop audio if timer is reset or navigated away
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
        audioRef.current = null;
      }
    }
  }, [isFinished, mounted]);

  const startTimer = useCallback((minutes: number) => {
    const newTimeLeft = minutes * 60;
    setTimeLeft(newTimeLeft);
    setIsRunning(true);
    setIsFinished(false);
    setSelectedPreset(minutes);
    localStorage.setItem('timerState', JSON.stringify({
      timeLeft: newTimeLeft,
      isRunning: true,
      isFinished: false,
      selectedPreset: minutes,
      timestamp: Date.now(),
    }));
  }, []);

  const toggleTimer = useCallback(() => {
    if (timeLeft !== null && timeLeft > 0) {
      setIsRunning((prev) => !prev);
    }
  }, [timeLeft]);

  const resetTimer = useCallback(() => {
    if (selectedPreset !== null) {
      const newTimeLeft = selectedPreset * 60;
      setTimeLeft(newTimeLeft);
      setIsRunning(false);
      setIsFinished(false);
      localStorage.setItem('timerState', JSON.stringify({
        timeLeft: newTimeLeft,
        isRunning: false,
        isFinished: false,
        selectedPreset,
        timestamp: Date.now(),
      }));
      setShowResetModal(false);
    }
  }, [selectedPreset]);

  const formatDate = (date: Date) => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    return {
      day: days[date.getDay()],
      date: `${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`,
    };
  };

  const formatClockTime = (date: Date) => {
    let hours = date.getHours();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12; // the hour '0' should be '12'
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const seconds = date.getSeconds().toString().padStart(2, '0');
    return { 
      hours: hours.toString().padStart(2, '0'), 
      minutes, 
      seconds,
      ampm 
    };
  };

  const dateInfo = formatDate(currentTime);
  const clockTime = formatClockTime(currentTime);

  const handleBackClick = () => {
    if (timeLeft !== null && timeLeft > 0 && !isFinished) {
      setShowWarningModal(true);
    } else {
      // Reset to preset selection page
      resetToPresetSelection();
    }
  };

  const resetToPresetSelection = () => {
    // Stop audio if playing
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    localStorage.removeItem('timerState');
    setTimeLeft(null);
    setIsRunning(false);
    setIsFinished(false);
    setSelectedPreset(null);
  };

  const handleConfirmLeave = () => {
    resetToPresetSelection();
    setShowWarningModal(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex flex-col items-center justify-center sm:justify-start p-4 pt-8 sm:pt-16 md:pt-20 pb-24 relative overflow-hidden">
      {/* Background decorative elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-blue-300/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-purple-300/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
      </div>

      <div className="relative z-10 w-full max-w-7xl mx-auto mt-0 sm:mt-6 md:mt-8">
        {/* Back Button - Only show when timer is active */}
        {timeDisplay && (
          <motion.button
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            whileHover={{ 
              scale: 1.05,
              transition: { duration: 0.1, ease: 'easeOut' }
            }}
            whileTap={{ scale: 0.95 }}
            onClick={handleBackClick}
            className="mb-4 sm:mb-6 flex items-center gap-2 px-4 py-2 bg-white/80 dark:bg-gray-800/80 backdrop-blur-md rounded-lg shadow-lg border border-white/20 dark:border-gray-700/20 text-gray-900 dark:text-white hover:bg-white dark:hover:bg-gray-800 transition-colors duration-100"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="text-sm font-semibold">Back</span>
          </motion.button>
        )}

        {/* Top bar with date and time */}
        {mounted && (
          <div className="flex flex-col sm:flex-row justify-center sm:justify-between items-center mb-6 sm:mb-8 gap-4">
            {/* Left: Date */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md rounded-xl px-4 py-3 sm:px-6 sm:py-4 shadow-lg border border-white/20 dark:border-gray-700/20 w-full sm:w-auto text-center sm:text-left"
            >
              <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                {dateInfo.day}
              </div>
              <div className="text-base sm:text-xl font-semibold text-gray-900 dark:text-white">
                {dateInfo.date}
              </div>
            </motion.div>

            {/* Right: Real-time clock */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md rounded-xl px-4 py-3 sm:px-6 sm:py-4 shadow-lg border border-white/20 dark:border-gray-700/20 w-full sm:w-auto text-center sm:text-left"
            >
              <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">
                Current Time
              </div>
              <div className="flex items-center justify-center sm:justify-start gap-2 text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">
                <span>{clockTime.hours}</span>
                <span className="animate-pulse">:</span>
                <span>{clockTime.minutes}</span>
                <span className="animate-pulse">:</span>
                <span>{clockTime.seconds}</span>
                <span className="ml-1 text-lg sm:text-xl">{clockTime.ampm}</span>
              </div>
            </motion.div>
          </div>
        )}

        {/* Main timer display */}
        {!isFinished && timeDisplay && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col items-center justify-center mb-8 w-full"
          >
            {/* Active timer indicator */}
            {selectedPreset !== null && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-8 mt-4 px-4 py-2 bg-blue-500/20 dark:bg-blue-400/20 backdrop-blur-md rounded-lg border border-blue-500/50 dark:border-blue-400/50 shadow-lg"
              >
                <div className="flex items-center gap-2 text-sm sm:text-base">
                  <motion.span
                    animate={isRunning ? {
                      scale: [1, 1.2, 1],
                    } : {}}
                    transition={{
                      duration: 1.5,
                      repeat: isRunning ? Infinity : 0,
                      ease: 'easeInOut'
                    }}
                    className="text-blue-600 dark:text-blue-400 font-bold"
                  >
                    {isRunning ? '▶' : '⏸'}
                  </motion.span>
                  <span className="text-gray-900 dark:text-white font-semibold">
                    {isRunning ? '実行中' : '一時停止'}: {selectedPreset}分のタイマー
                  </span>
                </div>
              </motion.div>
            )}
            <div className="flex items-center justify-center gap-1 sm:gap-2 md:gap-3 lg:gap-4 flex-wrap max-w-full">
              {/* Hours - small gap between digits */}
              <div className="flex gap-0.5 sm:gap-1">
                {timeDisplay.hours.split('').map((digit, idx) => (
                  <DigitCard
                    key={`hour-${idx}`}
                    digit={digit}
                    index={idx}
                    isAlarm={isAlarm}
                    groupType="hours"
                  />
                ))}
              </div>
              
              <Colon isBlinking={true} />
              
              {/* Minutes - small gap between digits */}
              <div className="flex gap-0.5 sm:gap-1">
                {timeDisplay.minutes.split('').map((digit, idx) => (
                  <DigitCard
                    key={`min-${idx + 2}`}
                    digit={digit}
                    index={idx + 2}
                    isAlarm={isAlarm}
                    groupType="minutes"
                  />
                ))}
              </div>
              
              <Colon isBlinking={true} />
              
              {/* Seconds - small gap between digits */}
              <div className="flex gap-0.5 sm:gap-1">
                {timeDisplay.seconds.split('').map((digit, idx) => (
                  <DigitCard
                    key={`sec-${idx + 4}`}
                    digit={digit}
                    index={idx + 4}
                    isAlarm={isAlarm}
                    groupType="seconds"
                  />
                ))}
              </div>
            </div>

            {/* Control buttons */}
            <div className="flex gap-4 mt-8">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                transition={{ duration: 0.15, ease: 'easeOut' }}
                onClick={toggleTimer}
                className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-lg flex items-center gap-2 transition-colors duration-150"
              >
                {isRunning ? (
                  <>
                    <Pause className="w-5 h-5" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="w-5 h-5" />
                    Resume
                  </>
                )}
              </motion.button>
              {selectedPreset !== null && (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  transition={{ duration: 0.15, ease: 'easeOut' }}
                  onClick={() => setShowResetModal(true)}
                  className="px-6 py-3 bg-gray-600 hover:bg-gray-700 text-white rounded-xl font-semibold shadow-lg flex items-center gap-2 transition-colors duration-150"
                >
                  <RotateCcw className="w-5 h-5" />
                  Reset
                </motion.button>
              )}
            </div>
          </motion.div>
        )}

        {/* Finished state */}
        <AnimatePresence>
          {isFinished && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: 50 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="flex flex-col items-center justify-center mb-8"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 200, damping: 15 }}
                className="bg-gradient-to-br from-green-500/20 via-emerald-500/20 to-teal-500/20 backdrop-blur-md rounded-3xl px-12 py-8 border-2 border-green-400/50 shadow-2xl mb-8"
              >
                <motion.h2
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="text-5xl sm:text-6xl md:text-7xl font-bold text-green-600 dark:text-green-400 text-center"
                >
                  Finished!
                </motion.h2>
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.4 }}
                  className="text-xl text-gray-700 dark:text-gray-300 text-center mt-4"
                >
                  Great job! You completed your study session.
                </motion.p>
              </motion.div>

              <div className="flex flex-col sm:flex-row gap-4">
                <motion.button
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.6, duration: 0.2 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    // Stop audio if playing
                    if (audioRef.current) {
                      audioRef.current.pause();
                      audioRef.current.currentTime = 0;
                      audioRef.current = null;
                    }
                    if (selectedPreset !== null) {
                      startTimer(selectedPreset);
                    }
                  }}
                  className="px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-xl font-semibold shadow-lg flex items-center justify-center gap-2 text-lg transition-all duration-150"
                >
                  <RotateCcw className="w-6 h-6" />
                  Restart
                </motion.button>
                <motion.button
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.7, duration: 0.2 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    // Stop audio if playing
                    if (audioRef.current) {
                      audioRef.current.pause();
                      audioRef.current.currentTime = 0;
                      audioRef.current = null;
                    }
                    resetToPresetSelection();
                  }}
                  className="px-8 py-4 bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white rounded-xl font-semibold shadow-lg flex items-center justify-center gap-2 text-lg transition-all duration-150"
                >
                  <span className="text-2xl">🏠</span>
                  <span>Home</span>
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Preset time cards */}
        {!timeDisplay && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-8"
          >
            <h2 className="text-2xl font-bold text-center mb-6 text-gray-900 dark:text-white">
            ✨ Select Study Duration ✨
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {PRESET_TIMES.map((preset, index) => {
                const isSelected = selectedPreset === preset.minutes;
                const isActive = isSelected && isRunning;
                return (
                  <motion.button
                    key={preset.label}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ 
                      opacity: 1, 
                      scale: 1,
                      borderColor: isActive ? 'rgba(59, 130, 246, 1)' : isSelected ? 'rgba(34, 197, 94, 1)' : undefined,
                    }}
                    transition={{ delay: index * 0.1, duration: 0.2 }}
                    whileHover={{ 
                      scale: 1.05, 
                      y: -5,
                      transition: { duration: 0.1, ease: 'easeOut' }
                    }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => startTimer(preset.minutes)}
                    className={`
                      bg-gradient-to-br ${GRADIENT_COLORS[index % GRADIENT_COLORS.length]}
                      backdrop-blur-md rounded-2xl p-6
                      border-2 ${isActive 
                        ? 'border-blue-500 dark:border-blue-400 shadow-blue-500/50' 
                        : isSelected 
                        ? 'border-green-500 dark:border-green-400 shadow-green-500/50' 
                        : 'border-white/30 dark:border-gray-600/30'}
                      shadow-xl hover:shadow-2xl
                      transition-all duration-75
                      relative
                      ${isActive ? 'ring-4 ring-blue-500/30 dark:ring-blue-400/30' : ''}
                      animated-gradient-overlay
                    `}
                  >
                    {isActive && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="absolute -top-2 -right-2 bg-blue-500 dark:bg-blue-400 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold shadow-lg"
                      >
                        ▶
                      </motion.div>
                    )}
                    {isSelected && !isRunning && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="absolute -top-2 -right-2 bg-green-500 dark:bg-green-400 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold shadow-lg"
                      >
                        ⏸
                      </motion.div>
                    )}
                    <div className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white mb-2">
                      {preset.minutes < 1 ? `${Math.round(preset.minutes * 60)} 秒` : `${preset.minutes} 分`}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-300">
                      {preset.minutes < 1 ? `${Math.round(preset.minutes * 60)} seconds` : `${preset.minutes} minutes`}
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        )}
      </div>

      {/* Warning Modal */}
      <AnimatePresence>
        {showWarningModal && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowWarningModal(false)}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
            />
            {/* Modal */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
            >
              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-6 border border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                    Stop Timer?
                  </h3>
                  <button
                    onClick={() => setShowWarningModal(false)}
                    className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <p className="text-gray-600 dark:text-gray-300 mb-6">
                  Are you sure you want to stop the timer? Your progress will be lost.
                </p>
                <div className="flex gap-3">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setShowWarningModal(false)}
                    className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg font-semibold hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors duration-150"
                  >
                    Cancel
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleConfirmLeave}
                    className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-colors duration-150"
                  >
                    Stop Timer
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Reset Confirmation Modal */}
      <AnimatePresence>
        {showResetModal && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowResetModal(false)}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
            />
            {/* Modal */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
            >
              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-6 border border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                    Reset Timer?
                  </h3>
                  <button
                    onClick={() => setShowResetModal(false)}
                    className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <p className="text-gray-600 dark:text-gray-300 mb-6">
                  Are you sure you want to reset the timer? Your current progress will be lost.
                </p>
                <div className="flex gap-3">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setShowResetModal(false)}
                    className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg font-semibold hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors duration-150"
                  >
                    Cancel
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={resetTimer}
                    className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-colors duration-150"
                  >
                    Reset Timer
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Copyright Footer */}
      <footer className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 py-3 transition-colors duration-300 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <p className="text-lg mb-2 text-gray-500 dark:text-gray-400 transition-colors duration-300">
              集中して頑張りましょう！
            </p>
          </div>
          <div className="flex items-center justify-center space-x-2 text-xs text-gray-500 dark:text-gray-400 transition-colors duration-300">
            <span>© 2025 Foysal Mahmud</span>
            <span>•</span>
            <Link
              href="https://www.linkedin.com/in/md-foysal-mahmud/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center hover:text-japanese-blue dark:hover:text-blue-400 transition-colors duration-300"
            >
              <Linkedin className="h-3 w-3 mr-1" />
              LinkedIn
            </Link>
            <span>•</span>
            <Link
              href="https://github.com/foysal-mahmud"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center hover:text-japanese-blue dark:hover:text-blue-400 transition-colors duration-300"
            >
              <Github className="h-3 w-3 mr-1" />
              GitHub
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

