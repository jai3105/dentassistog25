import React, { useState, useEffect, useRef } from 'react';
import { Appointment, PatientReminder, HealthReport } from '../../types';
import { useTranslation } from '../../contexts/LanguageContext';
import { Calendar, Smile, FileText, Bell, Check, Sun, Moon, Bot, User, Send } from 'lucide-react';
import { format, addDays, endOfWeek, eachDayOfInterval, isSameDay } from 'date-fns';
import { startHealthCoachChat } from '../../services/geminiService';
import { Spinner } from '../common/Spinner';
import type { Chat } from '@google/genai';


// --- MOCK DATA ---
const mockAppointments: Omit<Appointment, 'id' | 'patientId' | 'patientName' | 'status'>[] = [
    { doctor: 'Dr. Gupta', procedure: 'Routine Check-up', date: format(addDays(new Date(), 3), 'yyyy-MM-dd'), time: '11:00' },
    { doctor: 'Dr. Sharma', procedure: 'Follow-up', date: format(addDays(new Date(), 10), 'yyyy-MM-dd'), time: '14:30' },
];

const mockReports: HealthReport[] = [
    { id: 'rep-1', title: 'Dental X-Ray Report', date: '2024-07-15', url: '#' },
    { id: 'rep-2', title: 'Treatment Plan Summary', date: '2024-06-20', url: '#' },
];

const mockReminders: PatientReminder[] = [
    { id: 'rem-1', title: 'Take antibiotic', time: '09:00 AM', type: 'medication', completed: false },
    { id: 'rem-2', title: `Appt with ${mockAppointments[0].doctor}`, time: `in 3 days`, type: 'appointment', completed: false },
    { id: 'rem-3', title: 'Avoid hard foods', time: 'All day', type: 'custom', completed: true },
];

const BRUSHING_LOG_KEY = 'patientCompanion_brushingLog_v1';

// --- Sub-components ---
const DashboardCard: React.FC<{ title: string; icon: React.ReactNode; children: React.ReactNode; className?: string }> = ({ title, icon, children, className }) => (
    <div className={`bg-surface-dark p-6 rounded-lg shadow-md border border-border-dark h-full flex flex-col ${className}`}>
        <div className="flex items-center gap-3 mb-4">
            <div className="text-brand-primary">{icon}</div>
            <h3 className="text-xl font-bold text-text-primary-dark">{title}</h3>
        </div>
        <div className="flex-grow min-h-0 flex flex-col">{children}</div>
    </div>
);

const TodaysFocus: React.FC = () => {
    const nextAppointment = mockAppointments[0];
    const todaysReminders = mockReminders.filter(r => !r.completed);

    return (
        <div className="bg-gradient-to-br from-brand-aurora-start/20 to-brand-aurora-end/20 p-6 rounded-lg text-white border border-brand-primary/50">
            <h2 className="text-2xl font-bold">Today's Focus</h2>
            <p className="text-sm opacity-80 mb-4">Your personalized summary for today.</p>
            <div className="space-y-3">
                <div className="bg-black/20 p-3 rounded-md">
                    <p className="font-semibold text-brand-secondary">Next Appointment</p>
                    <p>{nextAppointment.procedure} with {nextAppointment.doctor}</p>
                    <p className="text-sm opacity-80">{format(new Date(nextAppointment.date), 'EEEE, MMM do')} @ {nextAppointment.time}</p>
                </div>
                {todaysReminders.length > 0 && (
                     <div className="bg-black/20 p-3 rounded-md">
                        <p className="font-semibold text-brand-secondary">Active Reminders</p>
                        <ul className="list-disc list-inside text-sm mt-1">
                            {todaysReminders.map(r => <li key={r.id}>{r.title}</li>)}
                        </ul>
                    </div>
                )}
            </div>
        </div>
    );
};

const HealthCoach: React.FC = () => {
    const [chat, setChat] = useState<Chat | null>(null);
    const [history, setHistory] = useState<{ role: 'user' | 'model', text: string }[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    
    useEffect(() => {
        const startConversation = async () => {
            setIsLoading(true);
            try {
                const chatInstance = startHealthCoachChat();
                setChat(chatInstance);
                
                const response = await chatInstance.sendMessage({ message: "Hello, please introduce yourself as my AI Oral Health Coach and ask how you can help me." });
                setHistory([{ role: 'model', text: response.text }]);
            } catch (e) {
                console.error("Health coach init error:", e);
                setHistory([{ role: 'model', text: "Hello! I am your AI Oral Health Coach. I'm having a little trouble starting up, but I'm here to help. What can I assist you with today?" }]);
            } finally {
                setIsLoading(false);
            }
        };

        startConversation();
    }, []);
    
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [history, isLoading]);

    const handleSend = async () => {
        if (!input.trim() || !chat || isLoading) return;
        const userMessage = { role: 'user' as const, text: input };
        setHistory(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);
        try {
            const response = await chat.sendMessage({ message: input });
            setHistory(prev => [...prev, { role: 'model', text: response.text }]);
        } catch (e) {
            setHistory(prev => [...prev, { role: 'model', text: "I'm having some trouble right now. Please try again later." }]);
        } finally {
            setIsLoading(false);
        }
    };
    
    return (
        <div className="flex flex-col flex-grow">
            <div className="flex-1 min-h-0 p-4 overflow-y-auto space-y-4">
                {history.map((msg, index) => (
                    <div key={index} className={`flex items-start gap-2 ${msg.role === 'model' ? 'justify-start' : 'justify-end'}`}>
                        {msg.role === 'model' && <Bot size={20} className="text-brand-primary flex-shrink-0 mt-1"/>}
                        <div className={`px-3 py-2 rounded-lg max-w-sm text-sm ${msg.role === 'model' ? 'bg-background-dark' : 'bg-brand-primary text-white'}`}>{msg.text}</div>
                    </div>
                ))}
                {isLoading && history.length > 0 && (
                    <div className="flex items-start gap-2 justify-start">
                        <Bot size={20} className="text-brand-primary flex-shrink-0 mt-1"/>
                        <div className="px-3 py-2 rounded-lg bg-background-dark"><Spinner/></div>
                    </div>
                )}
                {isLoading && history.length === 0 && (
                    <div className="flex justify-center items-center h-full"><Spinner/></div>
                )}
                <div ref={messagesEndRef} />
            </div>
            <div className="mt-2 pt-4 border-t border-border-dark flex items-center gap-3 flex-shrink-0">
                <input
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyPress={e => e.key === 'Enter' && handleSend}
                    placeholder="Ask a question about oral hygiene..."
                    className="flex-1 bg-background-dark border border-border-dark rounded-full py-2 px-4 text-sm text-text-primary-dark placeholder:text-text-secondary-dark focus:outline-none focus:ring-2 focus:ring-brand-primary"
                    disabled={isLoading}
                />
                <button
                    onClick={handleSend}
                    disabled={isLoading || !input.trim()}
                    className="bg-brand-primary p-3 rounded-full text-white disabled:opacity-50 transition-colors hover:bg-teal-500"
                    aria-label="Send message"
                >
                    <Send size={16}/>
                </button>
            </div>
        </div>
    );
};

// --- Main Component ---
export const PatientCompanion: React.FC = () => {
    return (
        <div className="max-w-7xl mx-auto space-y-8 animate-fade-in">
            <div className="text-center">
                <h1 className="text-4xl font-extrabold text-text-primary-dark">Patient Companion</h1>
                <p className="text-text-secondary-dark mt-2">Your personal hub for managing your dental health journey.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-6">
                    <TodaysFocus />
                     <DashboardCard title="Health Reports" icon={<FileText size={24} />}>
                        <ul className="space-y-2">
                            {mockReports.map(report => (
                                <li key={report.id} className="flex justify-between items-center p-3 bg-background-dark rounded-lg">
                                    <div>
                                        <p className="font-semibold text-text-primary-dark">{report.title}</p>
                                        <p className="text-xs text-text-secondary-dark">{report.date}</p>
                                    </div>
                                    <a href={report.url} className="text-sm font-semibold text-brand-primary hover:underline">View</a>
                                </li>
                            ))}
                        </ul>
                    </DashboardCard>
                </div>
                <DashboardCard title="AI Oral Health Coach" icon={<Bot size={24} />} className="min-h-[400px]">
                    <HealthCoach />
                </DashboardCard>
            </div>
        </div>
    );
};
