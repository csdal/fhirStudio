import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function Setup({ onConnect }) {
    const [url, setUrl] = useState('https://cdr.fhirlab.net/fhir');
    const [token, setToken] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!url) return;

        sessionStorage.setItem('fhirBaseUrl', url.trim());
        if (token.trim()) {
            sessionStorage.setItem('fhirToken', token.trim());
        } else {
            sessionStorage.removeItem('fhirToken');
        }
        onConnect();
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
            <Card className="w-full max-w-md shadow-lg">
                <CardHeader className="space-y-1">
                    <div className="w-12 h-12 bg-blue-600 text-white rounded-lg flex items-center justify-center font-bold text-xl mb-2">⚕</div>
                    <CardTitle className="text-xl font-bold">Connect to FHIR Server</CardTitle>
                    <CardDescription>Direct Client-Side integration workspace</CardDescription>
                </CardHeader>
                <form onSubmit={handleSubmit}>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">FHIR Base URL *</label>
                            <Input
                                type="url"
                                value={url}
                                onChange={(e) => setUrl(e.target.value)}
                                placeholder="https://cdr.fhirlab.net/fhir"
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Bearer Token</label>
                            <Input
                                type="password"
                                value={token}
                                onChange={(e) => setToken(e.target.value)}
                                placeholder="Optional static Bearer token..."
                            />
                        </div>
                    </CardContent>
                    <CardFooter>
                        <Button type="submit" className="w-full">Initialize Session</Button>
                    </CardFooter>
                </form>
            </Card>
        </div>
    );
}