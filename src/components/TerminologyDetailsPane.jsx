// src/components/TerminologyDetailsPane.jsx
import { useEffect, useState } from 'react';
import { fetchFHIR } from '../api/fhirClient';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export default function TerminologyDetailsPane({ resourceType, resourceId }) {
    const [resource, setResource] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Inner View Mode: 'overview', 'concepts', 'json'
    const [viewMode, setViewMode] = useState('overview');

    useEffect(() => {
        const loadResource = async () => {
            setLoading(true);
            setError(null);
            setViewMode('overview'); // reset tab on new selection
            try {
                const data = await fetchFHIR(`/${resourceType}/${resourceId}`);
                setResource(data);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };
        if (resourceId && resourceType) loadResource();
    }, [resourceType, resourceId]);

    if (loading) return <div className="flex-1 flex justify-center items-center text-slate-400 animate-pulse">Loading terminology dictionary...</div>;
    if (error) return <div className="flex-1 flex justify-center items-center text-red-500 p-6">Error: {error}</div>;
    if (!resource) return <div className="flex-1 flex justify-center items-center text-slate-400">Knowledge artifact not found</div>;

    const statusColors = {
        active: 'bg-green-50 text-green-700 border-green-200',
        draft: 'bg-amber-50 text-amber-700 border-amber-200',
        retired: 'bg-red-50 text-red-700 border-red-200',
        unknown: 'bg-slate-100 text-slate-600'
    };

    const currentStatus = resource.status || 'unknown';

    // Helpers to parse FHIR concepts based on resource type
    let concepts = [];
    if (resourceType === 'CodeSystem') {
        concepts = resource.concept || [];
    } else if (resourceType === 'ValueSet') {
        // ValueSets can be expanded or composed
        concepts = resource.expansion?.contains || resource.compose?.include?.flatMap(inc => inc.concept || []) || [];
    }

    // Helper for ConceptMaps
    let mappings = [];
    if (resourceType === 'ConceptMap') {
        mappings = resource.group?.flatMap(g =>
            g.element?.flatMap(e =>
                e.target?.map(t => ({ source: e.code, target: t.code, equivalence: t.equivalence, display: t.display })) || []
            ) || []
        ) || [];
    }

    return (
        <div className="flex-1 flex flex-col h-full overflow-hidden">
            {/* Anchor Header */}
            <div className="h-14 bg-white border-b border-slate-200 flex items-center px-6 justify-between shrink-0">
                <div className="text-[14px] font-semibold flex items-center gap-3 text-slate-800">
                    Terminology Authority
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-mono border">{resource.id}</span>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                <Card className="bg-white shadow-sm border-slate-200">
                    <CardHeader className="pb-0 border-b border-slate-100 bg-slate-50/50">
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <CardTitle className="text-lg text-slate-800 font-bold mb-1">
                                    {resource.title || resource.name || 'Unnamed Terminology Artifact'}
                                </CardTitle>
                                <div className="text-xs text-slate-500 font-mono">{resource.url || 'No Canonical URL Listed'}</div>
                            </div>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase tracking-wider ${statusColors[currentStatus]}`}>
                                {currentStatus}
                            </span>
                        </div>

                        {/* Inner Tabs Component */}
                        <div className="flex gap-6 border-b border-slate-200">
                            <button
                                onClick={() => setViewMode('overview')}
                                className={`pb-2 text-[13px] font-semibold transition-colors border-b-2 ${viewMode === 'overview' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                            >
                                Overview
                            </button>
                            <button
                                onClick={() => setViewMode('concepts')}
                                className={`pb-2 text-[13px] font-semibold transition-colors border-b-2 ${viewMode === 'concepts' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                            >
                                {resourceType === 'ConceptMap' ? 'Mapping Rules' : 'Concepts & Codes'}
                            </button>
                            <button
                                onClick={() => setViewMode('json')}
                                className={`pb-2 text-[13px] font-semibold transition-colors border-b-2 ${viewMode === 'json' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                            >
                                Resource JSON
                            </button>
                        </div>
                    </CardHeader>

                    <CardContent className="p-0">
                        {/* VIEW MODE: OVERVIEW */}
                        {viewMode === 'overview' && (
                            <div className="p-5 grid grid-cols-2 gap-6 text-sm">
                                <div className="col-span-2">
                                    <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Description</div>
                                    <div className="text-slate-700 leading-relaxed text-[13px]">{resource.description || 'No description provided for this terminology dictionary.'}</div>
                                </div>
                                <div>
                                    <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Publisher / Author</div>
                                    <div className="font-medium text-slate-800">{resource.publisher || '—'}</div>
                                </div>
                                <div>
                                    <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Version Identity</div>
                                    <div className="font-semibold text-slate-800 font-mono">{resource.version || '—'}</div>
                                </div>
                                <div>
                                    <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Publication Date</div>
                                    <div className="font-medium text-slate-800">{resource.date ? resource.date.split('T')[0] : '—'}</div>
                                </div>
                                <div>
                                    <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Experimental</div>
                                    <div className="font-medium text-slate-800">{resource.experimental ? 'True (Non-Production)' : 'False (Production Ready)'}</div>
                                </div>
                            </div>
                        )}

                        {/* VIEW MODE: CONCEPTS / MAPPINGS */}
                        {viewMode === 'concepts' && (
                            <div className="max-h-[500px] overflow-y-auto">
                                <table className="w-full text-xs text-left">
                                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium sticky top-0">
                                        {resourceType === 'ConceptMap' ? (
                                            <tr>
                                                <th className="px-4 py-3">Source Code</th>
                                                <th className="px-4 py-3">Equivalence</th>
                                                <th className="px-4 py-3">Target Code</th>
                                                <th className="px-4 py-3">Target Display</th>
                                            </tr>
                                        ) : (
                                            <tr>
                                                <th className="px-4 py-3 w-32">Code</th>
                                                <th className="px-4 py-3 w-64">Display string</th>
                                                <th className="px-4 py-3">Definition</th>
                                            </tr>
                                        )}
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 text-slate-700">
                                        {resourceType === 'ConceptMap' ? (
                                            mappings.length === 0 ? <tr><td colSpan="4" className="p-6 text-center text-slate-400">No mapping elements found in this structure.</td></tr> :
                                                mappings.map((m, idx) => (
                                                    <tr key={idx} className="hover:bg-slate-50/50">
                                                        <td className="px-4 py-2.5 font-mono font-bold text-blue-600">{m.source}</td>
                                                        <td className="px-4 py-2.5 font-mono text-[10px] uppercase tracking-wider text-slate-500">{m.equivalence}</td>
                                                        <td className="px-4 py-2.5 font-mono font-bold text-emerald-600">{m.target}</td>
                                                        <td className="px-4 py-2.5">{m.display || '—'}</td>
                                                    </tr>
                                                ))
                                        ) : (
                                            concepts.length === 0 ? <tr><td colSpan="3" className="p-6 text-center text-slate-400">No concepts found. (ValueSets may require expansion).</td></tr> :
                                                concepts.map((c, idx) => (
                                                    <tr key={idx} className="hover:bg-slate-50/50">
                                                        <td className="px-4 py-3 font-mono font-bold text-blue-600">{c.code}</td>
                                                        <td className="px-4 py-3 font-medium text-slate-900">{c.display || '—'}</td>
                                                        <td className="px-4 py-3 text-slate-600 line-clamp-2">{c.definition || '—'}</td>
                                                    </tr>
                                                ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* VIEW MODE: JSON */}
                        {viewMode === 'json' && (
                            <div className="p-4 bg-[#0f1117] max-h-[500px] overflow-y-auto">
                                <pre className="text-[11.5px] font-mono text-[#abb2bf] leading-relaxed">
                                    {JSON.stringify(resource, null, 2)}
                                </pre>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}