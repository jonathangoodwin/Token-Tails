import React, { useState, useEffect } from 'react';
import * as d3 from 'd3';
import * as topojson from 'topojson-client';
import { GeoJsonFeature, PartnershipData, ModalType } from './types';
import PixelGlobe from './components/PixelGlobe';
import { PixelButton, PixelCard, LoadingSpinner, PixelBadge } from './components/RetroUI';
import AdminPanel from './components/AdminPanel';
import { Globe, X, Zap, Database, Lock } from 'lucide-react';

// Initial Mock Data
const INITIAL_PARTNERSHIPS: PartnershipData[] = [
  { countryName: "United States of America", status: "active", description: "HQ Node. Mainframe access established.", since: "1985" },
  { countryName: "Japan", status: "active", description: "Tokyo Uplink. Robotics division sync complete.", since: "1992" },
  { countryName: "Brazil", status: "pending", description: "Data stream initializing via Amazonia fiber.", since: "2024" }
];

const App: React.FC = () => {
  const [view, setView] = useState<'globe' | 'admin'>('globe');
  const [countries, setCountries] = useState<GeoJsonFeature[]>([]);
  const [partnerships, setPartnerships] = useState<PartnershipData[]>(INITIAL_PARTNERSHIPS);
  const [selectedCountry, setSelectedCountry] = useState<GeoJsonFeature | null>(null);
  
  useEffect(() => {
    // Load World Topology
    fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json')
      .then(res => res.json())
      .then(worldData => {
        // @ts-ignore - topojson typings are tricky in single file
        const featureCollection = topojson.feature(worldData, worldData.objects.countries);
        setCountries((featureCollection as any).features);
      });
  }, []);

  // Create a map for O(1) lookups in the globe component
  const partnershipStatusMap = partnerships.reduce((acc, p) => {
    acc[p.countryName] = p.status;
    return acc;
  }, {} as Record<string, string>);

  const handleCountryClick = async (country: GeoJsonFeature) => {
    setSelectedCountry(country);
  };

  // --- Admin Actions ---

  const handleUpdateStatus = (countryName: string, status: 'active' | 'pending') => {
    setPartnerships(prev => prev.map(p => 
      p.countryName === countryName ? { ...p, status } : p
    ));
  };

  const handleUpdateDetails = (countryName: string, description: string, since: string) => {
    setPartnerships(prev => prev.map(p => 
      p.countryName === countryName ? { ...p, description, since } : p
    ));
  };

  const handleRemovePartnership = (countryName: string) => {
    setPartnerships(prev => prev.filter(p => p.countryName !== countryName));
  };

  const handleAddPartnership = (countryName: string, status: 'active' | 'pending') => {
    const newP: PartnershipData = {
      countryName,
      status,
      description: "Connection initialized via Admin Console.",
      since: new Date().getFullYear().toString(),
      generatedInsight: "" 
    };
    // Avoid duplicates
    if (!partnerships.find(p => p.countryName === countryName)) {
      setPartnerships(prev => [...prev, newP]);
    }
  };

  const closeModal = () => {
    setSelectedCountry(null);
  };

  // --- Rendering ---

  if (view === 'admin') {
    // Derive country list for dropdown
    const availableCountryNames = countries
      .map(c => c.properties.name)
      .filter(name => name) // Ensure no nulls
      .sort((a, b) => a.localeCompare(b));

    return (
      <div className="min-h-screen bg-pink-50 relative selection:bg-pink-200">
         <AdminPanel 
            partnerships={partnerships} 
            availableCountries={availableCountryNames}
            onUpdateStatus={handleUpdateStatus} 
            onUpdateDetails={handleUpdateDetails}
            onRemove={handleRemovePartnership}
            onAdd={handleAddPartnership}
            onBack={() => setView('globe')}
         />
      </div>
    );
  }

  // Globe View
  return (
    <div className="min-h-screen bg-pink-50 relative selection:bg-pink-200">
      
      {/* Header */}
      <header className="absolute top-0 left-0 w-full p-6 flex justify-between items-center z-10 pointer-events-none">
        <div className="bg-white/80 backdrop-blur-sm p-4 border-4 border-indigo-200 pointer-events-auto pixel-shadow flex items-center gap-4">
          <img 
            src="https://tokentails-nfts.fra1.cdn.digitaloceanspaces.com/w/logo/logo.webp" 
            alt="Token Tails Logo" 
            className="h-16 w-auto object-contain" 
          />
          <h1 className="text-4xl font-bold text-indigo-900 tracking-wide">TOKEN TAILS</h1>
        </div>
        
        <div className="flex gap-4 pointer-events-auto">
          {/* Legend */}
          <div className="bg-white/80 backdrop-blur-sm p-4 border-4 border-indigo-200 pixel-shadow hidden md:block">
             <div className="flex flex-col gap-2 text-lg">
               <div className="flex items-center gap-2"><div className="w-4 h-4 bg-yellow-300 border border-indigo-900"></div> Shelters Live</div>
               <div className="flex items-center gap-2"><div className="w-4 h-4 bg-amber-500 border border-indigo-900"></div> Shelters Coming Soon</div>
             </div>
          </div>
          
          {/* Admin Toggle */}
          <button 
            onClick={() => setView('admin')}
            className="bg-indigo-600 text-white p-4 border-b-4 border-indigo-800 active:scale-95 transition-transform hover:bg-indigo-500 pixel-shadow"
            title="Access Backend"
          >
            <Lock className="w-6 h-6" />
          </button>
        </div>
      </header>

      {/* Main Globe Area */}
      <main className="w-full h-screen flex justify-center items-center overflow-hidden">
        {countries.length > 0 ? (
          <PixelGlobe 
            countries={countries} 
            partnershipStatusMap={partnershipStatusMap}
            onCountryClick={handleCountryClick}
          />
        ) : (
          <LoadingSpinner />
        )}
      </main>

      {/* Footer Controls */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-4 pointer-events-auto">
        <div className="text-center text-indigo-400 text-lg animate-pulse">
           DRAG TO ROTATE • CLICK TO VIEW DATA
        </div>
      </div>

      {/* MODAL OVERLAY (READ ONLY) */}
      {selectedCountry && (
        <div className="fixed inset-0 bg-indigo-900/50 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div className="max-w-lg w-full">
            <PixelCard title={selectedCountry.properties.name} className="relative animate-[bounce_0.2s_ease-out]">
              <button 
                onClick={closeModal}
                className="absolute top-2 right-2 p-1 hover:bg-pink-100 border-2 border-transparent hover:border-pink-300"
              >
                <X className="w-6 h-6 text-indigo-900" />
              </button>

              {(() => {
                const data = partnerships.find(p => p.countryName === selectedCountry.properties.name);
                
                if (data) {
                    return (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between mb-4 bg-indigo-50 p-2 border-2 border-indigo-100">
                          <span className="text-lg text-indigo-800 font-bold">CURRENT STATUS:</span>
                          <PixelBadge status={data.status} />
                        </div>

                        <div className="bg-indigo-50 p-4 border-2 border-indigo-100">
                          <h4 className="text-xl font-bold text-indigo-700 flex items-center gap-2 mb-2">
                            <Database className="w-5 h-5" /> DATABASE RECORD
                          </h4>
                          <p className="text-xl leading-snug">{data.description}</p>
                          <p className="text-indigo-400 mt-2 text-sm">Est. {data.since}</p>
                        </div>

                        <div className="pt-4 border-t-2 border-indigo-100 mt-4 flex justify-end">
                           <PixelButton variant="secondary" onClick={closeModal}>Close Data Link</PixelButton>
                        </div>
                      </div>
                    );
                } else {
                    return (
                        <div className="space-y-6 text-center py-6">
                            <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-2">
                                <Globe className="w-8 h-8 text-indigo-300" />
                            </div>
                            <div>
                                <h3 className="text-2xl text-indigo-800 font-bold">NO ACTIVE UPLINK</h3>
                                <p className="text-lg text-indigo-500">Region is offline.</p>
                            </div>
                            <div className="bg-slate-50 p-3 border-2 border-slate-200 inline-block text-slate-500">
                                Contact Administrator to initialize node.
                            </div>
                            <div className="pt-4">
                                <PixelButton variant="secondary" onClick={closeModal}>Close</PixelButton>
                            </div>
                        </div>
                    )
                }
              })()}
            </PixelCard>
          </div>
        </div>
      )}

    </div>
  );
};

export default App;