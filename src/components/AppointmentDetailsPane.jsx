// src/components/AppointmentDetailsPane.jsx
import { useEffect, useState } from 'react';
import { fetchFHIR } from '../api/fhirClient';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export default function AppointmentDetailsPane({ appId }) {
    const [appointment, setAppointment] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const loadAppointmentData = async () => {
            setLoading(true);
            setError(null);
            try {
                const data = await fetchFHIR(`/Appointment/${appId}`);
                setAppointment(data);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };
        if (appId) loadAppointmentData();
    }, [appId]);

    if (loading) return <div className="flex-1 flex justify-center items-center text-slate-400 animate-pulse">Loading scheduling tracking matrix...</div>;
    if (error) return <div className="flex-1 flex justify-center items-center text-red-500 p-6">Error: {error}</div>;
    if (!appointment) return <div className="flex-1 flex justify-center items-center text-slate-400">Resource entity matrix empty</div>;

    const statusColors = {
        booked: 'bg-blue-100 text-blue-700 border-blue-200',
        arrived: 'bg-amber-100 text-amber-700 border-amber-200',
        fulfilled: 'bg-green-100 text-green-700 border-green-200',
        cancelled: 'bg-red-100 text-red-700 border-red-200'
    };

    return (
        <div className="flex-1 flex flex-col h-full overflow-hidden">
            <div className="h-14 bg-white border-b border-slate-200 flex items-center px-6 justify-between shrink-0">
                <div className="text-[14px] font-semibold flex items-center gap-3 text-slate-800">
                    Encounter Appointment Allocation
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-mono border">{appointment.id}</span>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                <Card className="bg-white shadow-sm border-slate-200">
                    <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50/50">
                        <CardTitle className="text-base text-slate-800 font-bold flex justify-between items-center">
                            <span>{appointment.description || 'General Medical Consultation'}</span>
                            <span className={`px-2.5 py-0.5 rounded text-[11px] font-bold border uppercase tracking-wider ${statusColors[appointment.status] || 'bg-slate-100 text-slate-700'}`}>
                                {appointment.status}
                            </span>
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-5 grid grid-cols-2 gap-6 text-sm">
                        <div>
                            <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Execution Start Time</div>
                            <div className="font-semibold text-slate-800">{appointment.start ? new Date(appointment.start).toLocaleString() : '—'}</div>
                        </div>
                        <div>
                            <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Execution End Time</div>
                            <div className="font-semibold text-slate-800">{appointment.end ? new Date(appointment.end).toLocaleString() : '—'}</div>
                        </div>
                        <div>
                            <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Minutes Duration</div>
                            <div className="font-medium text-slate-700">{appointment.minutesDuration ? `${appointment.minutesDuration} Minutes` : '—'}</div>
                        </div>
                        <div>
                            <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Service Type Coding</div>
                            <div className="text-xs font-mono bg-slate-100 px-1.5 py-0.5 rounded border inline-block mt-0.5 text-slate-700">
                                {appointment.serviceType?.[0]?.text || 'Standard Consultation'}
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="bg-white shadow-sm border-slate-200">
                    <CardHeader className="py-3 border-b border-slate-100">
                        <CardTitle className="text-xs font-bold text-slate-400 tracking-wider uppercase">Resource Payload JSON</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4">
                        <pre className="text-[11.5px] font-mono bg-[#0f1117] text-[#abb2bf] p-4 rounded-lg overflow-x-auto border border-slate-800 leading-relaxed max-h-96">
                            {JSON.stringify(appointment, null, 2)}
                        </pre>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}