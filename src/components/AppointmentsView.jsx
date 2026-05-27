import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchFHIR } from '../api/fhirClient';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import AppointmentDetailsPane from './AppointmentDetailsPane';

export default function AppointmentsView() {
    const { appId } = useParams();
    const navigate = useNavigate();

    // Primary Workspace Core States
    const [appointments, setAppointments] = useState([]);
    const [patientMap, setPatientMap] = useState({});
    const [practitionerMap, setPractitionerMap] = useState({});
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // Search Parameter Controls
    const [searchName, setSearchName] = useState('');
    const [searchDate, setSearchDate] = useState('');

    // Pagination Parameters
    const [pageSize, setPageSize] = useState(10);
    const [nextUrl, setNextUrl] = useState(null);
    const [prevUrl, setPrevUrl] = useState(null);

    // Fixed: Enforced standard FHIR '_sort=-date' parameter rule
    const [currentUrl, setCurrentUrl] = useState('/Appointment?_sort=-date&_count=10&_include=Appointment:patient&_include=Appointment:practitioner');

    const loadAppointments = (url) => {
        setLoading(true);
        setError(null);

        let targetUrl = url;
        if (!targetUrl.includes('_sort=-date')) {
            targetUrl += (targetUrl.includes('?') ? '&' : '?') + '_sort=-date';
        }
        setCurrentUrl(targetUrl);

        fetchFHIR(targetUrl).then(bundle => {
            const entries = bundle.entry || [];
            const appResources = entries.filter(e => e.resource?.resourceType === 'Appointment').map(e => e.resource);
            const patientResources = entries.filter(e => e.resource?.resourceType === 'Patient').map(e => e.resource);
            const practitionerResources = entries.filter(e => e.resource?.resourceType === 'Practitioner').map(e => e.resource);

            const newPatientMap = { ...patientMap };
            patientResources.forEach(p => {
                const name = `${p.name?.[0]?.given?.join(' ') || ''} ${p.name?.[0]?.family || ''}`.trim();
                newPatientMap[p.id] = name || 'Unknown Patient';
            });

            const newPractitionerMap = { ...practitionerMap };
            practitionerResources.forEach(pr => {
                const name = `${pr.name?.[0]?.given?.join(' ') || ''} ${pr.name?.[0]?.family || ''}`.trim();
                newPractitionerMap[pr.id] = name || 'Unknown Provider';
            });

            setPatientMap(newPatientMap);
            setPractitionerMap(newPractitionerMap);
            setAppointments(appResources);

            setNextUrl(bundle.link?.find(l => l.relation === 'next')?.url || null);
            setPrevUrl(bundle.link?.find(l => l.relation === 'previous')?.url || null);
            setLoading(false);
        }).catch(err => {
            setError(err.message);
            setLoading(false);
        });
    };

    useEffect(() => {
        loadAppointments(currentUrl);
    }, []);

    const handleSearch = (e) => {
        e.preventDefault();
        let query = `/Appointment?_sort=-date&_count=${pageSize}`;
        if (searchDate) query += `&date=${searchDate}`;
        loadAppointments(query);
        navigate('/appointments');
    };

    const handleClearDate = () => {
        setSearchDate('');
        loadAppointments(`/Appointment?_sort=-date&_count=${pageSize}`);
        navigate('/appointments');
    };

    const handlePageSizeChange = (e) => {
        const newSize = e.target.value;
        setPageSize(newSize);
        let query = `/Appointment?_sort=-date&_count=${newSize}`;
        if (searchDate) query += `&date=${searchDate}`;
        loadAppointments(query);
    };

    const getActorName = (app, type) => {
        const participant = app.participant?.find(p => p.actor?.reference?.startsWith(`${type}/`));
        if (!participant) return '—';
        const id = participant.actor.reference.split('/').pop();
        return type === 'Patient' ? patientMap[id] || 'Loading...' : practitionerMap[id] || 'Loading...';
    };

    const filteredAppointments = appointments.filter(app => {
        if (!searchName.trim()) return true;
        const pName = getActorName(app, 'Patient').toLowerCase();
        const prName = getActorName(app, 'Practitioner').toLowerCase();
        const term = searchName.toLowerCase();
        return pName.includes(term) || prName.includes(term);
    });

    const statusBadgeStyles = {
        booked: 'bg-blue-50 text-blue-700 border-blue-200',
        arrived: 'bg-amber-50 text-amber-700 border-amber-200',
        fulfilled: 'bg-green-50 text-green-700 border-green-200',
        cancelled: 'bg-red-50 text-red-700 border-red-200'
    };

    return (
        <div className="flex-1 flex overflow-hidden h-full">
            {/* --- LEFT PANEL: Master List Workspace --- */}
            <div className="w-[320px] shrink-0 bg-white border-r border-slate-200 flex flex-col h-full">

                {/* Compact Upper Form Controls Filter Row Container */}
                <div className="p-3 border-b border-slate-100 flex flex-col gap-2 bg-slate-50/50">
                    <form onSubmit={handleSearch} className="space-y-2">
                        <div className="flex gap-1.5 relative">
                            <div className="relative flex-1">
                                <Input
                                    type="date"
                                    value={searchDate}
                                    onChange={e => setSearchDate(e.target.value)}
                                    className="h-8 text-[12px] bg-white pr-7"
                                />
                                {searchDate && (
                                    <button
                                        type="button"
                                        onClick={handleClearDate}
                                        className="absolute inset-y-0 right-2 flex items-center text-slate-400 hover:text-slate-700 font-bold text-[12px]"
                                    >
                                        ✕
                                    </button>
                                )}
                            </div>
                            <Button type="submit" variant="secondary" className="h-8 text-[12px] bg-slate-200 text-slate-800 px-2.5">
                                Go
                            </Button>
                        </div>

                        <div className="relative">
                            <Input
                                value={searchName}
                                onChange={e => setSearchName(e.target.value)}
                                placeholder="Filter Patient or Clinician..."
                                className="h-8 text-[12px] bg-white pr-8"
                            />
                            {searchName && (
                                <button
                                    type="button"
                                    onClick={() => setSearchName('')}
                                    className="absolute inset-y-0 right-2 flex items-center text-slate-400 hover:text-slate-700 font-bold text-[13px]"
                                >
                                    ✕
                                </button>
                            )}
                        </div>
                    </form>
                </div>

                {/* Scrollable Records Roster */}
                <div className="flex-1 overflow-y-auto">
                    {error && <div className="p-3 m-2 text-xs text-red-600 bg-red-50 rounded border border-red-100">{error}</div>}
                    {loading ? (
                        <div className="p-4 text-sm text-slate-500 text-center animate-pulse">Querying schedule database...</div>
                    ) : filteredAppointments.length === 0 ? null : (
                        filteredAppointments.map(app => {
                            const isSelected = appId === String(app.id);
                            const appDate = app.start ? app.start.split('T')[0] : '—';
                            const appTime = app.start ? new Date(app.start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';

                            return (
                                <div
                                    key={app.id}
                                    onClick={() => navigate(`/appointments/${app.id}`)}
                                    className={`p-3 border-b border-slate-100 cursor-pointer transition-colors flex flex-col gap-1.5 ${isSelected ? 'bg-[#eff6ff] border-l-2 border-l-blue-600' : 'hover:bg-slate-50 border-l-2 border-l-transparent'
                                        }`}
                                >
                                    <div className="flex justify-between items-start gap-2">
                                        <div className={`text-[13px] font-semibold truncate ${isSelected ? 'text-blue-700' : 'text-slate-900'}`}>
                                            {app.description || 'Medical Evaluation'}
                                        </div>
                                        <span className={`px-1.5 py-0.2 text-[9px] rounded font-bold uppercase border shrink-0 ${statusBadgeStyles[app.status] || 'bg-slate-50'}`}>
                                            {app.status}
                                        </span>
                                    </div>

                                    <div className="text-[12px] text-slate-600 flex flex-col gap-0.5">
                                        <div className="truncate"><span className="text-slate-400">Pt:</span> {getActorName(app, 'Patient')}</div>
                                        <div className="truncate"><span className="text-slate-400">Doc:</span> {getActorName(app, 'Practitioner')}</div>
                                    </div>

                                    <div className="text-[10px] text-slate-400 font-mono mt-0.5 flex justify-between">
                                        <span>ID: {app.id}</span>
                                        <span className="font-sans font-medium text-slate-500">{appDate} • {appTime}</span>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                {/* Table Operation Footnotes Pagination */}
                <div className="p-3 border-t border-slate-200 flex items-center justify-between bg-slate-50 shrink-0">
                    <Button variant="outline" className="h-7 text-[11px] px-2 bg-white" disabled={!prevUrl || loading} onClick={() => loadAppointments(prevUrl)}>← Prev</Button>

                    <select
                        value={pageSize}
                        onChange={handlePageSizeChange}
                        className="text-[10px] text-slate-500 font-mono bg-white px-2 py-1 rounded border border-slate-200 focus:outline-none cursor-pointer"
                    >
                        <option value={10}>Limit: 10</option>
                        <option value={30}>Limit: 30</option>
                        <option value={50}>Limit: 50</option>
                    </select>

                    <Button variant="outline" className="h-7 text-[11px] px-2 bg-white" disabled={!nextUrl || loading} onClick={() => loadAppointments(nextUrl)}>Next →</Button>
                </div>
            </div>

            {/* --- RIGHT PANEL: Action Detail View Workspace --- */}
            <div className="flex-1 bg-[#f5f6f8] flex flex-col overflow-hidden h-full">
                {appId ? (
                    <AppointmentDetailsPane appId={appId} onRefresh={() => loadAppointments(currentUrl)} />
                ) : (
                    <div className="flex-1 flex items-center justify-center text-slate-400 flex-col gap-3">
                        <div className="text-4xl opacity-20">📅</div>
                        <div className="text-[14px] font-medium text-slate-600">No Appointment Selected</div>
                    </div>
                )}
            </div>
        </div>
    );
}