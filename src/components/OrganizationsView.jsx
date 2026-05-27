// src/components/OrganizationsView.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchFHIR } from '../api/fhirClient';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import OrganizationForm from './OrganizationForm';
import OrganizationDetailsPane from './OrganizationDetailsPane';

export default function OrganizationsView() {
    const { orgId } = useParams();
    const navigate = useNavigate();

    const [orgs, setOrgs] = useState([]);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [orgToEdit, setOrgToEdit] = useState(null);
    const [parentTarget, setParentTarget] = useState(null); // Used to pass context down to child components

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [search, setSearch] = useState('');

    const [pageSize, setPageSize] = useState(10);
    const [nextUrl, setNextUrl] = useState(null);
    const [prevUrl, setPrevUrl] = useState(null);
    const [currentUrl, setCurrentUrl] = useState('/Organization?_count=10');

    const loadOrganizations = (url) => {
        setLoading(true);
        setError(null);
        setCurrentUrl(url);

        fetchFHIR(url).then(bundle => {
            setOrgs(bundle.entry?.map(e => e.resource) || []);
            setNextUrl(bundle.link?.find(l => l.relation === 'next')?.url || null);
            setPrevUrl(bundle.link?.find(l => l.relation === 'previous')?.url || null);
            setLoading(false);
        }).catch(err => {
            setError(err.message);
            setLoading(false);
        });
    };

    useEffect(() => {
        loadOrganizations(currentUrl);
    }, [orgId]);

    const handleSearch = (e) => {
        e.preventDefault();
        const query = search.trim() ? `/Organization?name=${encodeURIComponent(search)}&_count=${pageSize}` : `/Organization?_count=${pageSize}`;
        loadOrganizations(query);
        navigate('/organizations');
        setIsFormOpen(false);
    };

    const handleClear = () => {
        setSearch('');
        loadOrganizations(`/Organization?_count=${pageSize}`);
        navigate('/organizations');
        setIsFormOpen(false);
    };

    const handlePageSizeChange = (e) => {
        const newSize = e.target.value;
        setPageSize(newSize);
        const query = search.trim() ? `/Organization?name=${encodeURIComponent(search)}&_count=${newSize}` : `/Organization?_count=${newSize}`;
        loadOrganizations(query);
    };

    const handleCreateNew = () => {
        navigate('/organizations');
        setOrgToEdit(null);
        setParentTarget(null);
        setIsFormOpen(true);
    };

    const handleEdit = (orgObj) => {
        setOrgToEdit(orgObj);
        setParentTarget(null);
        setIsFormOpen(true);
    };

    const handleAddChild = (parentObj) => {
        setOrgToEdit(null);
        setParentTarget(parentObj); // Inject parent organization context dynamically
        setIsFormOpen(true);
    };

    const handleFormSuccess = () => {
        setIsFormOpen(false);
        loadOrganizations(currentUrl);
    };

    return (
        <div className="flex-1 flex overflow-hidden h-full">
            {/* --- LEFT PANEL --- */}
            <div className="w-[320px] shrink-0 bg-white border-r border-slate-200 flex flex-col h-full">
                <div className="p-3 border-b border-slate-100 flex flex-col gap-2 bg-slate-50/50">
                    <Button onClick={handleCreateNew} className="w-full text-[12.5px] h-9 bg-blue-600 hover:bg-blue-700 text-white">
                        + Add New Organization
                    </Button>
                    <form onSubmit={handleSearch} className="flex gap-2 mt-1">
                        <div className="relative flex-1">
                            <Input
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                placeholder="Search organization..."
                                className="h-8 text-[13px] bg-white pr-8"
                            />
                            {search && (
                                <button
                                    type="button"
                                    onClick={handleClear}
                                    className="absolute inset-y-0 right-2 flex items-center text-slate-400 hover:text-slate-700 font-bold text-[14px]"
                                >
                                    ✕
                                </button>
                            )}
                        </div>
                        <Button type="submit" variant="secondary" className="h-8 px-3 text-[12px] bg-slate-200 text-slate-800">Search</Button>
                    </form>
                </div>

                <div className="flex-1 overflow-y-auto">
                    {error && <div className="p-3 m-2 text-xs text-red-600 bg-red-50 rounded border border-red-100">{error}</div>}
                    {loading ? (
                        <div className="p-4 text-sm text-slate-500 text-center animate-pulse">Loading records...</div>
                    ) : orgs.length === 0 ? (
                        <div className="p-4 text-sm text-slate-400 text-center">No facilities found.</div>
                    ) : (
                        orgs.map(o => {
                            const isSelected = orgId === String(o.id);
                            const hasParent = !!o.partOf?.reference;
                            return (
                                <div
                                    key={o.id}
                                    onClick={() => {
                                        setIsFormOpen(false);
                                        navigate(`/organizations/${o.id}`);
                                    }}
                                    className={`p-3 border-b border-slate-100 cursor-pointer transition-colors flex gap-3 items-start ${isSelected && !isFormOpen ? 'bg-[#eff6ff] border-l-2 border-l-blue-600' : 'hover:bg-slate-50 border-l-2 border-l-transparent'}`}
                                >
                                    <div className="min-w-0 flex-1">
                                        <div className={`text-[13.5px] font-semibold truncate ${isSelected && !isFormOpen ? 'text-blue-700' : 'text-slate-900'}`}>
                                            {o.name || 'Unnamed Institution'}
                                        </div>
                                        <div className="text-[11px] text-slate-500 mt-1 flex justify-between items-center">
                                            <span className="font-mono text-xs text-slate-400">ID: {o.id}</span>
                                            {hasParent && <span className="bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded text-[9.5px] font-medium">Sub-node</span>}
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                <div className="p-3 border-t border-slate-200 flex items-center justify-between bg-slate-50 shrink-0">
                    <Button variant="outline" className="h-7 text-[11px] px-2 bg-white" disabled={!prevUrl || loading} onClick={() => loadOrganizations(prevUrl)}>← Prev</Button>

                    <select
                        value={pageSize}
                        onChange={handlePageSizeChange}
                        className="text-[10px] text-slate-500 font-mono bg-white px-2 py-1 rounded border border-slate-200 focus:outline-none cursor-pointer"
                    >
                        <option value={10}>Limit: 10</option>
                        <option value={30}>Limit: 30</option>
                        <option value={50}>Limit: 50</option>
                    </select>

                    <Button variant="outline" className="h-7 text-[11px] px-2 bg-white" disabled={!nextUrl || loading} onClick={() => loadOrganizations(nextUrl)}>Next →</Button>
                </div>
            </div>

            {/* --- RIGHT PANEL --- */}
            <div className="flex-1 bg-[#f5f6f8] flex flex-col overflow-hidden h-full">
                {isFormOpen ? (
                    <div className="p-6 overflow-y-auto">
                        <OrganizationForm
                            organization={orgToEdit}
                            parentOrg={parentTarget}
                            onSuccess={handleFormSuccess}
                            onCancel={() => {
                                setIsFormOpen(false);
                                if (!orgToEdit && orgId) navigate(`/organizations/${orgId}`);
                            }}
                        />
                    </div>
                ) : orgId ? (
                    <OrganizationDetailsPane id={orgId} onEdit={handleEdit} onAddChild={handleAddChild} />
                ) : (
                    <div className="flex-1 flex items-center justify-center text-slate-400 flex-col gap-3">
                        <div className="text-4xl opacity-20">🏥</div>
                        <div className="text-[14px] font-medium text-slate-600">No Organization Selected</div>
                        <div className="text-[13px]">Select a facility node or create an infrastructure layer to begin.</div>
                    </div>
                )}
            </div>
        </div>
    );
}