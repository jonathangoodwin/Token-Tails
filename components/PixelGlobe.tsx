import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { GeoJsonFeature } from '../types';

interface PixelGlobeProps {
  countries: GeoJsonFeature[];
  partnershipStatusMap: Record<string, string>; // Country Name -> Status
  onCountryClick: (country: GeoJsonFeature) => void;
}

const PixelGlobe: React.FC<PixelGlobeProps> = ({ countries, partnershipStatusMap, onCountryClick }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [rotation, setRotation] = useState<[number, number]>([0, 0]);
  const [hoveredCountry, setHoveredCountry] = useState<string | null>(null);

  // Constants for the pixel look
  // High internal resolution for crisp lines, styled to look pixelated
  const RENDER_SIZE = 1024; 
  const DISPLAY_SIZE = 600; 

  // Pre-calculate centroids and area to avoid expensive recalculation on every frame
  const countriesWithCentroids = useMemo(() => {
    return countries.map(feature => {
      let centroid = d3.geoCentroid(feature as any);
      let area = d3.geoArea(feature as any); // Area in steradians

      // Improvement: For MultiPolygons (like USA, France), find the largest polygon
      // to avoid the centroid being skewed by distant islands/territories.
      if (feature.geometry.type === 'MultiPolygon') {
        const coordinates = feature.geometry.coordinates;
        let maxArea = 0;
        let largestPolyCoords = coordinates[0];

        // Iterate through polygons to find the largest one
        coordinates.forEach((polyCoords: any) => {
             // Construct a temporary feature for area calculation
             const tempFeature = {
                 type: "Feature",
                 geometry: { type: "Polygon", coordinates: polyCoords }
             };
             const polyArea = d3.geoArea(tempFeature as any);
             if (polyArea > maxArea) {
                 maxArea = polyArea;
                 largestPolyCoords = polyCoords;
             }
        });

        // Recalculate centroid for just the largest polygon
        const largestPolyFeature = {
            type: "Feature",
            geometry: { type: "Polygon", coordinates: largestPolyCoords }
        };
        centroid = d3.geoCentroid(largestPolyFeature as any);
        area = maxArea; // Use the area of the main landmass for scaling logic
      }

      return {
        ...feature,
        properties: {
          ...feature.properties,
          centroid: centroid,
          area: area
        }
      };
    });
  }, [countries]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || countriesWithCentroids.length === 0) return;

    const context = canvas.getContext('2d');
    if (!context) return;

    // Projection setup
    const projection = d3.geoOrthographic()
      .fitSize([RENDER_SIZE, RENDER_SIZE], { type: "Sphere" } as any)
      .rotate([rotation[0], rotation[1]])
      .translate([RENDER_SIZE / 2, RENDER_SIZE / 2]);

    const path = d3.geoPath(projection, context);

    // Helper to draw the cat face "on" the sphere surface
    const drawCatFace = (feature: any) => {
      const centroid = feature.properties.centroid; // [lon, lat]
      const area = feature.properties.area || 0.01;
      const [lon, lat] = centroid;

      // 1. Visibility Check: Calculate distance from map center to feature center
      const r = projection.rotate();
      const centerPos = [-r[0], -r[1]];
      const distance = d3.geoDistance(centroid, centerPos as [number, number]);
      
      if (distance > 1.4) return; // Cutoff slightly before the edge

      // 2. Dynamic Scaling and Positioning
      // We calculate sizes in PIXELS relative to the RENDER_SIZE (1024), 
      // then convert back to DEGREES to place them on the globe.

      // Approximate pixels per degree of longitude at the equator.
      // Circumference = PI * Diameter.
      const pixelsPerDegree = (Math.PI * RENDER_SIZE) / 360; 

      // Calculate pixel size for the features (eyes, nose).
      // Based on country area.
      // Linear size (sqrt area) gives a better distribution than raw area.
      // Scaling Factor increased for larger faces (multiplier * 4.0)
      const linearSize = Math.sqrt(area) * 4.0; 
      
      // pxSize: The visual size of one "dot" (eye/nose).
      // Adjusted range: 4px (tiny countries) to 12px (large countries) on the 1024px canvas.
      const pxSize = Math.max(4, Math.min(12, linearSize * 28));

      // Spread: How far apart are the eyes from the center?
      // We explicitly set this based on pxSize to prevent condensation.
      // Target: Eye center is ~1.8x width away from nose center.
      const targetSpreadPx = pxSize * 1.8;

      // Convert target pixel spread to degrees of longitude/latitude
      const spreadDeg = targetSpreadPx / pixelsPerDegree;

      // Calculate Latitude Correction (Longitude lines get closer at poles)
      const safeLat = Math.max(-85, Math.min(85, lat));
      const latRad = safeLat * (Math.PI / 180);
      const lonScale = 1 / Math.cos(latRad);
      
      const dx = spreadDeg * lonScale; // Longitude offset
      const dy = spreadDeg;            // Latitude offset

      // Define face points in Geocoordinates (Lat/Lon)
      // Note: We use the calculated pxSize for the width/height of the rectangles
      const faceFeatures = [
        // Eyes
        { 
            color: '#451a03', 
            w: pxSize, 
            h: pxSize, 
            pts: [
                [lon - dx, lat + dy * 0.5], // Left Eye (Higher up)
                [lon + dx, lat + dy * 0.5]  // Right Eye
            ] 
        },
        // Nose (Central)
        { 
            color: '#451a03', 
            w: pxSize, 
            h: pxSize * 0.7, 
            pts: [[lon, lat - dy * 0.2]] 
        },
        // Cheeks
        { 
            color: '#f472b6', 
            w: pxSize * 1.2, 
            h: pxSize, 
            pts: [
                [lon - dx * 1.8, lat - dy * 0.2], // Left Cheek (Further out)
                [lon + dx * 1.8, lat - dy * 0.2]  // Right Cheek
            ] 
        }
      ];

      faceFeatures.forEach(group => {
         context.fillStyle = group.color;
         group.pts.forEach((pt) => {
            const projected = projection(pt as [number, number]);
            if (projected) {
               // Draw centered on the point
               context.fillRect(projected[0] - group.w/2, projected[1] - group.h/2, group.w, group.h);
            }
         });
      });
      
      // Draw Mouth 'w' shape
      // Located below the nose
      const mouthY = lat - dy * 0.8;
      const mouthDx = dx * 0.5;
      const mouthPts = [
         [lon - mouthDx, mouthY],
         [lon + mouthDx, mouthY]
      ];
      context.fillStyle = '#451a03';
      const mouthSize = Math.max(3, pxSize * 0.4);
      mouthPts.forEach(pt => {
         const proj = projection(pt as [number, number]);
         if (proj) context.fillRect(proj[0] - mouthSize/2, proj[1] - mouthSize/2, mouthSize, mouthSize);
      });
    };


    // Render loop
    const render = () => {
      context.clearRect(0, 0, RENDER_SIZE, RENDER_SIZE);

      // 1. Water (Sphere Background)
      context.beginPath();
      path({ type: 'Sphere' } as any);
      context.fillStyle = '#a5f3fc'; // Cyan-200
      context.fill();
      context.lineWidth = 4;
      context.strokeStyle = '#22d3ee'; // Cyan-400
      context.stroke();

      // 2. Graticules
      const graticule = d3.geoGraticule();
      context.beginPath();
      path(graticule());
      context.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      context.lineWidth = 2;
      context.stroke();

      // 3. Countries
      countriesWithCentroids.forEach((feature) => {
        const isHovered = feature.properties.name === hoveredCountry;
        const status = partnershipStatusMap[feature.properties.name];

        context.beginPath();
        path(feature as any);

        // Fill Logic
        if (status === 'active') {
          context.fillStyle = isHovered ? '#fef08a' : '#fde047'; // Yellow
        } else if (status === 'pending') {
          context.fillStyle = isHovered ? '#fbbf24' : '#f59e0b'; // Amber
        } else {
          context.fillStyle = isHovered ? '#c7d2fe' : '#e0e7ff'; // Indigo
        }
        
        context.fill();

        // Stroke Logic
        context.lineWidth = 2; 
        context.strokeStyle = '#6366f1'; 
        context.stroke();

        // 4. Artwork
        if (status === 'active') {
           drawCatFace(feature);
        }
        
        // Markers for non-active
        if (status && status !== 'active') {
             const centroid = feature.properties.centroid;
             // Check visibility
             const r = projection.rotate();
             const centerPos = [-r[0], -r[1]];
             if (d3.geoDistance(centroid, centerPos as [number, number]) < 1.4) {
                const proj = projection(centroid);
                if (proj) {
                    if (status === 'pending') {
                       context.fillStyle = '#b45309'; 
                       context.fillRect(proj[0] - 5, proj[1] - 5, 10, 10);
                    }
                }
             }
        }
      });

      // 6. Atmosphere/Gloss
      context.beginPath();
      path({ type: 'Sphere' } as any);
      context.strokeStyle = '#4338ca';
      context.lineWidth = 6;
      context.stroke();
    };

    render();

  }, [countriesWithCentroids, rotation, hoveredCountry, partnershipStatusMap]);

  // Drag Handling
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const drag = d3.drag<HTMLCanvasElement, unknown>()
      .on('drag', (event) => {
        const sensitivity = 0.25; 
        setRotation((curr) => {
          const newLambda = curr[0] + event.dx * sensitivity;
          const newPhi = Math.max(-90, Math.min(90, curr[1] + event.dy * sensitivity));
          return [newLambda, newPhi];
        });
      });

    d3.select(canvas).call(drag);
  }, []); 

  // Interaction Handling
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (RENDER_SIZE / rect.width);
    const y = (e.clientY - rect.top) * (RENDER_SIZE / rect.height);

    const projection = d3.geoOrthographic()
      .fitSize([RENDER_SIZE, RENDER_SIZE], { type: "Sphere" } as any)
      .rotate([rotation[0], rotation[1]])
      .translate([RENDER_SIZE / 2, RENDER_SIZE / 2]);

    const invert = projection.invert([x, y]);
    
    if (invert) {
      const found = countriesWithCentroids.find(country => d3.geoContains(country as any, invert));
      setHoveredCountry(found ? found.properties.name : null);
    } else {
      setHoveredCountry(null);
    }
  };

  const handleClick = () => {
    if (hoveredCountry) {
        const country = countriesWithCentroids.find(c => c.properties.name === hoveredCountry);
        if (country) onCountryClick(country);
    }
  };

  return (
    <div className="relative flex justify-center items-center">
      {/* The Glow Effect */}
      <div className="absolute w-[500px] h-[500px] bg-indigo-200 rounded-full blur-3xl opacity-30 -z-10 animate-pulse"></div>
      
      <canvas
        ref={canvasRef}
        width={RENDER_SIZE}
        height={RENDER_SIZE}
        style={{
          width: DISPLAY_SIZE,
          height: DISPLAY_SIZE,
          imageRendering: 'pixelated', 
          cursor: hoveredCountry ? 'pointer' : 'grab'
        }}
        onMouseMove={handleMouseMove}
        onClick={handleClick}
        className="touch-none"
      />
      
      {/* Floating Tooltip */}
      {hoveredCountry && (
        <div className="absolute top-10 bg-white border-2 border-indigo-900 px-2 py-1 text-xl pixel-shadow pointer-events-none z-20">
          {hoveredCountry}
        </div>
      )}
    </div>
  );
};

export default PixelGlobe;