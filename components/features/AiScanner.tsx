import React, { useState, useRef, useCallback, useEffect } from 'react';
import { analyzeOralHealthReport } from '../../services/geminiService';
import { Spinner } from '../common/Spinner';
import type { OralHealthReportCard, OralHealthSectionReport } from '../../types';
import { FileUp, Camera, Video, VideoOff, Wand2, CheckSquare, AlertTriangle, Smile, UploadCloud, ArrowRight, X } from 'lucide-react';
import { useTranslation } from '../../contexts/LanguageContext';

type ScanZone = 'upper_right' | 'upper_front' | 'upper_left' | 'lower_left' | 'lower_front' | 'lower_right';
const scanZones: ScanZone[] = ['upper_right', 'upper_front', 'upper_left', 'lower_left', 'lower_front', 'lower_right'];

const getZoneInstructions = (zone: ScanZone): string => {
    switch (zone) {
        case 'upper_right': return "Show your upper right back teeth.";
        case 'upper_front': return "Show your upper front teeth clearly.";
        case 'upper_left': return "Now, show your upper left back teeth.";
        case 'lower_left': return "Great! Let's see your lower left back teeth.";
        case 'lower_front': return "Show your lower front teeth.";
        case 'lower_right': return "Finally, show your lower right back teeth.";
        default: return "Getting ready...";
    }
};

const GradeDisplay: React.FC<{ score: number }> = ({ score }) => {
    let grade, color;
    if (score >= 9) { grade = 'A+'; color = 'text-green-400'; }
    else if (score >= 8) { grade = 'A'; color = 'text-green-400'; }
    else if (score >= 7) { grade = 'B'; color = 'text-yellow-400'; }
    else if (score >= 6) { grade = 'C'; color = 'text-orange-400'; }
    else if (score >= 4) { grade = 'D'; color = 'text-red-400'; }
    else { grade = 'F'; color = 'text-red-500'; }
    return <span className={`font-extrabold text-3xl ${color}`}>{grade}</span>;
};

const ReportCardDisplay: React.FC<{ report: OralHealthReportCard; onRestart: () => void }> = ({ report, onRestart }) => {
    return (
        <div className="bg-surface-dark p-6 rounded-lg shadow-lg border border-border-dark animate-fade-in">
            <h2 className="text-3xl font-bold text-center text-brand-primary mb-4">Oral Health Report Card</h2>
            
            <div className="grid grid-cols-2 gap-6 text-center mb-6">
                <div className="bg-background-dark p-4 rounded-lg">
                    <p className="text-sm text-text-secondary-dark">Overall Plaque Score</p>
                    <p className="text-4xl font-bold text-yellow-400">{report.overallPlaqueScore}/10</p>
                </div>
                <div className="bg-background-dark p-4 rounded-lg">
                    <p className="text-sm text-text-secondary-dark">Overall Gingivitis Score</p>
                    <p className="text-4xl font-bold text-red-400">{report.overallGingivitisScore}/10</p>
                </div>
            </div>

            <div className="bg-background-dark p-4 rounded-lg mb-6">
                <h4 className="font-semibold text-lg text-text-primary-dark mb-2">AI Summary</h4>
                <p className="text-text-secondary-dark text-sm">{report.overallSummary}</p>
            </div>

            <div className="mb-6">
                 <h4 className="font-semibold text-lg text-text-primary-dark mb-2">Zone-by-Zone Analysis</h4>
                 <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                     {report.sections.map(sec => (
                         <div key={sec.section} className="bg-background-dark p-3 rounded-md text-center">
                            <p className="text-xs font-bold uppercase text-text-secondary-dark">{sec.section.replace('_', ' ')}</p>
                             <GradeDisplay score={(sec.plaqueScore + sec.gingivitisScore) / 2} />
                             <p className="text-xs text-text-secondary-dark mt-1">P: {sec.plaqueScore} | G: {sec.gingivitisScore}</p>
                         </div>
                     ))}
                 </div>
            </div>

            <div className="mb-6">
                <h4 className="font-semibold text-lg text-text-primary-dark mb-2">Personalized Tips</h4>
                <ul className="list-disc list-inside space-y-1 text-text-secondary-dark text-sm">
                    {report.personalizedTips.map((tip, i) => <li key={i}>{tip}</li>)}
                </ul>
            </div>
            
            <button onClick={onRestart} className="w-full bg-brand-primary text-white font-bold py-3 rounded-lg hover:bg-teal-500">
                Start a New Scan
            </button>
        </div>
    );
};

export const AiScanner: React.FC = () => {
    const { t } = useTranslation();
    const [mode, setMode] = useState<'selector' | 'guided_scan' | 'results'>('selector');
    const [scanState, setScanState] = useState<{ zone: ScanZone; countdown: number } | null>(null);
    const [capturedImages, setCapturedImages] = useState<Map<ScanZone, string>>(new Map());
    const [report, setReport] = useState<OralHealthReportCard | null>(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const countdownIntervalRef = useRef<number | null>(null);

    const stopCamera = useCallback(() => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
    }, []);

    const reset = useCallback(() => {
        stopCamera();
        if (countdownIntervalRef.current) window.clearInterval(countdownIntervalRef.current);
        setMode('selector');
        setScanState(null);
        setCapturedImages(new Map());
        setReport(null);
        setIsAnalyzing(false);
        setError(null);
    }, [stopCamera]);

    const startGuidedScan = useCallback(async () => {
        reset();
        setMode('guided_scan');
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
            if (videoRef.current) videoRef.current.srcObject = stream;
            streamRef.current = stream;
            setScanState({ zone: scanZones[0], countdown: 5 });
        } catch (err) {
            console.error("Camera access error:", err);
            setError('Could not access camera. Please check permissions.');
            reset();
        }
    }, [reset]);

    const captureImage = useCallback(() => {
        if (!videoRef.current || !canvasRef.current || !scanState) return;
        const video = videoRef.current;
        const canvas = canvasRef.current;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvas.getContext('2d')?.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
        const imageDataUrl = canvas.toDataURL('image/jpeg');
        const base64Image = imageDataUrl.split(',')[1];
        
        setCapturedImages(prev => new Map(prev).set(scanState.zone, base64Image));

        const currentIndex = scanZones.indexOf(scanState.zone);
        if (currentIndex < scanZones.length - 1) {
            setScanState({ zone: scanZones[currentIndex + 1], countdown: 5 });
        } else {
            // All zones captured, start analysis
            setScanState(null);
            setIsAnalyzing(true);
        }
    }, [scanState]);

    useEffect(() => {
        if (scanState && mode === 'guided_scan') {
            countdownIntervalRef.current = window.setInterval(() => {
                setScanState(prev => {
                    if (!prev) return null;
                    if (prev.countdown > 1) {
                        return { ...prev, countdown: prev.countdown - 1 };
                    }
                    // Countdown finished
                    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
                    captureImage();
                    return prev;
                });
            }, 1000);
        }
        return () => {
            if (countdownIntervalRef.current) window.clearInterval(countdownIntervalRef.current);
        };
    }, [scanState, mode, captureImage]);
    
    useEffect(() => {
        if (isAnalyzing && capturedImages.size === scanZones.length) {
            const analyze = async () => {
                const images = Array.from(capturedImages.entries()).map(([section, base64Image]) => ({
                    section, base64Image, mimeType: 'image/jpeg'
                }));
                try {
                    const result = await analyzeOralHealthReport(images);
                    if(result.error) throw new Error(result.error);
                    setReport(result);
                    setMode('results');
                } catch(e: any) {
                    setError(e.message || "Analysis failed.");
                    setMode('guided_scan'); // Go back to allow retry?
                } finally {
                    setIsAnalyzing(false);
                    stopCamera();
                }
            };
            analyze();
        }
    }, [isAnalyzing, capturedImages, stopCamera]);


    if (mode === 'selector') {
        return (
            <div className="bg-surface-dark p-8 rounded-2xl shadow-lg border border-border-dark animate-fade-in">
                <div className="text-center">
                    <Smile size={72} className="text-brand-primary mx-auto" />
                    <h2 className="text-4xl font-extrabold mt-4 text-text-primary-dark">{t('aiscanner.title')}</h2>
                    <p className="text-text-secondary-dark mt-2 max-w-xl mx-auto">{t('aiscanner.sub')}</p>
                </div>
                <div className="mt-10 max-w-sm mx-auto">
                     <button onClick={startGuidedScan} className="flex items-center justify-center gap-3 p-6 rounded-2xl w-full text-center transition-all duration-300 transform hover:scale-105 bg-background-dark text-text-primary-dark shadow-md border border-border-dark hover:bg-border-dark">
                         <div className="w-16 h-16 rounded-full flex items-center justify-center bg-surface-dark"><Video size={40} className="text-brand-primary"/></div>
                         <span className="font-bold text-lg">Start Guided Scan</span>
                     </button>
                </div>
            </div>
        );
    }

    if (mode === 'guided_scan') {
        const progress = (capturedImages.size / scanZones.length) * 100;
        return (
            <div className="animate-fade-in relative">
                 <button onClick={reset} className="absolute top-2 right-2 z-20 bg-black/50 p-2 rounded-full text-white hover:bg-red-600">
                    <X size={20}/>
                 </button>
                <div className="w-full aspect-video bg-black rounded-lg relative overflow-hidden shadow-lg border-2 border-border-dark">
                    <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                    {scanState && (
                        <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center p-4 text-center">
                            <div className="text-6xl font-bold text-white mb-4">{scanState.countdown}</div>
                            <h3 className="text-2xl font-bold text-white">{getZoneInstructions(scanState.zone)}</h3>
                        </div>
                    )}
                    {isAnalyzing && (
                         <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center gap-4">
                            <Spinner />
                            <p className="text-white font-semibold text-xl animate-pulse">Generating your report card...</p>
                        </div>
                    )}
                </div>
                <div className="mt-4 p-4 bg-surface-dark rounded-lg space-y-3">
                    <h4 className="font-semibold">Scan Progress</h4>
                    <div className="w-full bg-background-dark rounded-full h-4"><div className="bg-brand-secondary h-4 rounded-full transition-all duration-500" style={{ width: `${progress}%` }}></div></div>
                    <div className="flex justify-between text-xs text-text-secondary-dark">
                        {scanZones.map(zone => (
                            <span key={zone} className={capturedImages.has(zone) ? 'font-bold text-brand-secondary' : ''}>{zone.replace('_', ' ')}</span>
                        ))}
                    </div>
                </div>
                {error && <p className="text-red-400 mt-2 text-center">{error}</p>}
                <canvas ref={canvasRef} className="hidden"></canvas>
            </div>
        );
    }

    if(mode === 'results' && report) {
        return <ReportCardDisplay report={report} onRestart={startGuidedScan} />;
    }
    
    return null;
};