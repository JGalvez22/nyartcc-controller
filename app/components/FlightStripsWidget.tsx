'use client'

import { useEffect, useState } from 'react'
import { Plane, GripVertical } from 'lucide-react'

interface Pilot {
  callsign: string
  name: string
  cid: number
  flight_plan: {
    aircraft: string
    aircraft_short: string
    departure: string
    arrival: string
    altitude: string
    route: string
  } | null
  altitude: number
  groundspeed: number
  heading: number
  latitude: number
  longitude: number
}

interface FlightStrip {
  callsign: string
  aircraft: string
  altitude: number
  speed: number
  departure: string
  arrival: string
  route: string
  type: 'departure' | 'arrival' | 'enroute'
}

export default function FlightStripsWidget({ isDraggable }: { isDraggable: boolean }) {
  const [strips, setStrips] = useState<FlightStrip[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchFlights = async () => {
      try {
        const response = await fetch('https://data.vatsim.net/v3/vatsim-data.json')
        const data = await response.json()

        // NYARTCC airports
        const nyAirports = ['KJFK', 'KLGA', 'KEWR', 'KTEB', 'KHPN', 'KISP', 'KFRG', 'KBDR', 'KHVN']

        const processedStrips: FlightStrip[] = data.pilots
          .filter((pilot: Pilot) => {
            if (!pilot.flight_plan) return false
            const dep = pilot.flight_plan.departure
            const arr = pilot.flight_plan.arrival
            return nyAirports.includes(dep) || nyAirports.includes(arr)
          })
          .map((pilot: Pilot) => {
            const isDeparture = nyAirports.includes(pilot.flight_plan!.departure)
            const isArrival = nyAirports.includes(pilot.flight_plan!.arrival)

            let type: 'departure' | 'arrival' | 'enroute' = 'enroute'
            if (isDeparture && !isArrival) type = 'departure'
            else if (isArrival && !isDeparture) type = 'arrival'
            else if (isDeparture && isArrival) type = pilot.altitude < 3000 ? 'arrival' : 'departure'

            return {
              callsign: pilot.callsign,
              aircraft: pilot.flight_plan?.aircraft_short || pilot.flight_plan?.aircraft || 'Unknown',
              altitude: Math.round(pilot.altitude),
              speed: Math.round(pilot.groundspeed),
              departure: pilot.flight_plan!.departure,
              arrival: pilot.flight_plan!.arrival,
              route: pilot.flight_plan?.route || '',
              type
            }
          })
          .sort((a, b) => {
            if (a.type !== b.type) {
              const order = { departure: 0, enroute: 1, arrival: 2 }
              return order[a.type] - order[b.type]
            }
            return a.callsign.localeCompare(b.callsign)
          })

        setStrips(processedStrips)
      } catch (err) {
        console.error('Error fetching flights:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchFlights()
    const interval = setInterval(fetchFlights, 15000)
    return () => clearInterval(interval)
  }, [])

  const departures = strips.filter(s => s.type === 'departure')
  const arrivals = strips.filter(s => s.type === 'arrival')
  const enroute = strips.filter(s => s.type === 'enroute')

  const FlightStripCard = ({ strip }: { strip: FlightStrip }) => {
    const typeColors = {
      departure: 'border-green-500/50 bg-green-900/20',
      arrival: 'border-blue-500/50 bg-blue-900/20',
      enroute: 'border-yellow-500/50 bg-yellow-900/20'
    }

    return (
      <div className={`rounded p-3 border-l-4 ${typeColors[strip.type]} bg-aviation-navy`}>
        <div className="flex items-center justify-between mb-2">
          <span className="text-white font-bold font-mono text-sm">{strip.callsign}</span>
          <span className="text-gray-400 text-xs">{strip.aircraft}</span>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <span className="text-gray-500">ALT:</span>
            <span className="text-aviation-accent ml-1 font-mono">{strip.altitude.toLocaleString()}ft</span>
          </div>
          <div>
            <span className="text-gray-500">SPD:</span>
            <span className="text-aviation-accent ml-1 font-mono">{strip.speed}kts</span>
          </div>
          <div>
            <span className="text-gray-500">DEP:</span>
            <span className="text-white ml-1 font-mono">{strip.departure}</span>
          </div>
          <div>
            <span className="text-gray-500">ARR:</span>
            <span className="text-white ml-1 font-mono">{strip.arrival}</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="widget">
      <div className="widget-header">
        <h2 className="widget-title">
          {isDraggable && <GripVertical className="w-5 h-5 text-gray-500 drag-handle cursor-move" />}
          <Plane className="w-5 h-5 text-aviation-accent" />
          Flight Strips ({strips.length})
        </h2>
      </div>

      {loading ? (
        <p className="text-gray-400 text-sm">Loading flights...</p>
      ) : strips.length === 0 ? (
        <p className="text-gray-500 text-sm">No active flights in NYARTCC area</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-[1fr,auto,1fr] gap-4">
          {/* Departures Column */}
          <div>
            <h3 className="text-green-400 font-semibold text-sm mb-3 flex items-center gap-2">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              Departures ({departures.length})
            </h3>
            <div className="space-y-2">
              {departures.length === 0 ? (
                <p className="text-gray-600 text-xs">No departures</p>
              ) : (
                departures.map((strip, idx) => <FlightStripCard key={idx} strip={strip} />)
              )}
            </div>
          </div>

          {/* Center Divider */}
          <div className="hidden md:block w-px bg-aviation-light/30"></div>

          {/* Arrivals Column */}
          <div>
            <h3 className="text-blue-400 font-semibold text-sm mb-3 flex items-center gap-2">
              <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
              Arrivals ({arrivals.length})
            </h3>
            <div className="space-y-2">
              {arrivals.length === 0 ? (
                <p className="text-gray-600 text-xs">No arrivals</p>
              ) : (
                arrivals.map((strip, idx) => <FlightStripCard key={idx} strip={strip} />)
              )}
            </div>
          </div>

          {/* Enroute Section (spans full width on mobile, bottom on desktop) */}
          {enroute.length > 0 && (
            <div className="md:col-span-3 mt-4">
              <h3 className="text-yellow-400 font-semibold text-sm mb-3 flex items-center gap-2">
                <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                Enroute ({enroute.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {enroute.map((strip, idx) => <FlightStripCard key={idx} strip={strip} />)}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
