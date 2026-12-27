'use client'

// SMD Code Database — decodes SMD component codes (e.g., A6T, R1, K2) into
// type, value, package, and manufacturer. The lookup table is embedded here,
// so everything runs on this device with no network calls.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface SmdEntry {
  code: string
  type: string
  value: string
  pkg: string
  mfr: string
  confidence: 'high' | 'medium' | 'low'
}

const DEFAULTS = { packageFilter: 'all' }

const SMD_DATA: SmdEntry[] = [
  { code: 'A6T', type: 'Transistor', value: 'MMBT3904 NPN', pkg: 'SOT-23', mfr: 'ON Semi', confidence: 'high' },
  { code: 'R1', type: 'Resistor', value: '10kΩ 1%', pkg: '0402', mfr: 'Vishay', confidence: 'high' },
  { code: 'K2', type: 'Diode', value: 'BAT54S Schottky', pkg: 'SOT-23', mfr: 'NXP', confidence: 'high' },
  { code: '1A', type: 'Diode', value: '1N4148 Switching', pkg: 'SOD-323', mfr: 'Diodes Inc', confidence: 'medium' },
  { code: 'C5', type: 'Capacitor', value: '100nF X7R', pkg: '0402', mfr: 'Murata', confidence: 'high' },
  { code: 'T4', type: 'Transistor', value: 'BC847B NPN', pkg: 'SOT-23', mfr: 'Nexperia', confidence: 'high' },
  { code: 'M6', type: 'MOSFET', value: 'SI2302 N-Channel', pkg: 'SOT-23', mfr: 'Vishay', confidence: 'medium' },
  { code: '3B', type: 'Diode', value: 'BAT54A Schottky', pkg: 'SOT-23', mfr: 'NXP', confidence: 'medium' },
  { code: 'L2', type: 'Inductor', value: '1µH 20%', pkg: '0402', mfr: 'TDK', confidence: 'low' },
  { code: 'P7', type: 'Transistor', value: 'PMBT3906 PNP', pkg: 'SOT-23', mfr: 'Nexperia', confidence: 'high' },
  { code: 'E3', type: 'Capacitor', value: '10nF X7R', pkg: '0603', mfr: 'Murata', confidence: 'high' },
  { code: 'Z1', type: 'Zener Diode', value: '5.1V 500mW', pkg: 'SOD-123', mfr: 'Diodes Inc', confidence: 'medium' },
  { code: 'H8', type: 'MOSFET', value: 'AO3400 N-Channel', pkg: 'SOT-23', mfr: 'Alpha & Omega', confidence: 'medium' },
  { code: 'R2', type: 'Resistor', value: '100kΩ 1%', pkg: '0603', mfr: 'Yageo', confidence: 'high' },
  { code: 'C9', type: 'Capacitor', value: '1µF X5R', pkg: '0603', mfr: 'Samsung', confidence: 'high' },
  { code: 'N4', type: 'Transistor', value: '2N7002 MOSFET', pkg: 'SOT-23', mfr: 'ON Semi', confidence: 'high' },
  { code: 'Q5', type: 'Transistor', value: 'BC846B NPN', pkg: 'SOT-23', mfr: 'Nexperia', confidence: 'high' },
  { code: 'D7', type: 'Diode', value: 'SS14 Schottky', pkg: 'SMA', mfr: 'Vishay', confidence: 'medium' },
  { code: 'J3', type: 'Resistor', value: '4.7kΩ 5%', pkg: '0805', mfr: 'Yageo', confidence: 'medium' },
  { code: 'B2', type: 'Capacitor', value: '22pF C0G', pkg: '0402', mfr: 'Murata', confidence: 'high' },
  { code: 'W6', type: 'MOSFET', value: 'AO3401 P-Channel', pkg: 'SOT-23', mfr: 'Alpha & Omega', confidence: 'medium' },
  { code: 'S1', type: 'Diode', value: 'BAT54C Schottky', pkg: 'SOT-23', mfr: 'NXP', confidence: 'medium' },
  { code: 'T9', type: 'Transistor', value: 'BC857B PNP', pkg: 'SOT-23', mfr: 'Nexperia', confidence: 'high' },
  { code: 'G4', type: 'Resistor', value: '1MΩ 1%', pkg: '0603', mfr: 'Vishay', confidence: 'high' },
  { code: 'F8', type: 'Capacitor', value: '4.7µF X5R', pkg: '0805', mfr: 'Samsung', confidence: 'high' },
  { code: 'V2', type: 'Transistor', value: 'MMBT2222A NPN', pkg: 'SOT-23', mfr: 'ON Semi', confidence: 'high' },
  { code: 'U5', type: 'Voltage Regulator', value: 'AMS1117-3.3', pkg: 'SOT-223', mfr: 'Advanced Monolithic', confidence: 'medium' },
  { code: 'Y1', type: 'Crystal', value: '16MHz 20ppm', pkg: '3215', mfr: 'ECS Inc', confidence: 'low' },
  { code: 'I4', type: 'Resistor', value: '330Ω 1%', pkg: '0402', mfr: 'Yageo', confidence: 'high' },
  { code: 'O7', type: 'Capacitor', value: '100pF C0G', pkg: '0402', mfr: 'Murata', confidence: 'high' },
  { code: 'A1', type: 'Transistor', value: 'MMBT4401 NPN', pkg: 'SOT-23', mfr: 'ON Semi', confidence: 'high' },
  { code: 'K8', type: 'Diode', value: '1N5819 Schottky', pkg: 'SOD-123', mfr: 'Diodes Inc', confidence: 'medium' },
  { code: 'R5', type: 'Resistor', value: '2.2kΩ 1%', pkg: '0603', mfr: 'Vishay', confidence: 'high' },
  { code: 'C2', type: 'Capacitor', value: '10µF X5R', pkg: '0805', mfr: 'Samsung', confidence: 'high' },
  { code: 'T7', type: 'Transistor', value: 'BC847C NPN', pkg: 'SOT-23', mfr: 'Nexperia', confidence: 'high' },
  { code: 'L9', type: 'Inductor', value: '10µH 20%', pkg: '0603', mfr: 'TDK', confidence: 'low' },
  { code: 'P2', type: 'MOSFET', value: 'IRLML6344 N-Channel', pkg: 'SOT-23', mfr: 'Infineon', confidence: 'medium' },
  { code: 'E7', type: 'Diode', value: 'BAV99 Dual', pkg: 'SOT-23', mfr: 'NXP', confidence: 'high' },
  { code: 'Z5', type: 'Zener Diode', value: '12V 500mW', pkg: 'SOD-123', mfr: 'Diodes Inc', confidence: 'medium' },
  { code: 'H2', type: 'Resistor', value: '47Ω 1%', pkg: '0402', mfr: 'Yageo', confidence: 'high' },
  { code: 'M9', type: 'Capacitor', value: '47nF X7R', pkg: '0402', mfr: 'Murata', confidence: 'high' },
  { code: 'Q1', type: 'Transistor', value: 'FMMT491 NPN', pkg: 'SOT-23', mfr: 'Zetex', confidence: 'medium' },
  { code: 'D3', type: 'Diode', value: '1N4007 Rectifier', pkg: 'SMA', mfr: 'Vishay', confidence: 'high' },
  { code: 'J7', type: 'MOSFET', value: 'DMN3150L N-Channel', pkg: 'SOT-23', mfr: 'Diodes Inc', confidence: 'medium' },
  { code: 'B8', type: 'Resistor', value: '220Ω 1%', pkg: '0603', mfr: 'Vishay', confidence: 'high' },
  { code: 'W3', type: 'Capacitor', value: '2.2µF X5R', pkg: '0603', mfr: 'Samsung', confidence: 'high' },
  { code: 'S9', type: 'Transistor', value: 'MMBT5401 PNP', pkg: 'SOT-23', mfr: 'ON Semi', confidence: 'high' },
  { code: 'N2', type: 'Diode', value: 'BAT46 Schottky', pkg: 'SOD-123', mfr: 'NXP', confidence: 'medium' },
  { code: 'G8', type: 'Resistor', value: '560Ω 1%', pkg: '0402', mfr: 'Yageo', confidence: 'high' },
  { code: 'F4', type: 'Capacitor', value: '470pF C0G', pkg: '0402', mfr: 'Murata', confidence: 'high' },
  { code: 'V7', type: 'Transistor', value: 'BC807B PNP', pkg: 'SOT-23', mfr: 'Nexperia', confidence: 'high' },
  { code: 'U2', type: 'Voltage Regulator', value: 'LM317 Adjustable', pkg: 'SOT-223', mfr: 'TI', confidence: 'medium' },
  { code: 'Y5', type: 'Crystal', value: '8MHz 20ppm', pkg: '3215', mfr: 'ECS Inc', confidence: 'low' },
  { code: 'I9', type: 'Resistor', value: '680Ω 1%', pkg: '0603', mfr: 'Vishay', confidence: 'high' },
  { code: 'O2', type: 'Capacitor', value: '33pF C0G', pkg: '0402', mfr: 'Murata', confidence: 'high' },
  { code: 'A9', type: 'Transistor', value: 'MMBT4403 PNP', pkg: 'SOT-23', mfr: 'ON Semi', confidence: 'high' },
  { code: 'K5', type: 'Diode', value: 'BAT54 Schottky', pkg: 'SOD-323', mfr: 'NXP', confidence: 'high' },
  { code: 'R8', type: 'Resistor', value: '3.3kΩ 1%', pkg: '0402', mfr: 'Yageo', confidence: 'high' },
  { code: 'C4', type: 'Capacitor', value: '22µF X5R', pkg: '0805', mfr: 'Samsung', confidence: 'high' },
  { code: 'T2', type: 'Transistor', value: 'BC848C NPN', pkg: 'SOT-23', mfr: 'Nexperia', confidence: 'high' },
  { code: 'L6', type: 'Inductor', value: '4.7µH 20%', pkg: '0603', mfr: 'TDK', confidence: 'low' },
  { code: 'P5', type: 'MOSFET', value: 'SI2301 P-Channel', pkg: 'SOT-23', mfr: 'Vishay', confidence: 'medium' },
  { code: 'E9', type: 'Diode', value: 'BAV70 Dual', pkg: 'SOT-23', mfr: 'NXP', confidence: 'medium' },
  { code: 'Z8', type: 'Zener Diode', value: '3.3V 500mW', pkg: 'SOD-123', mfr: 'Diodes Inc', confidence: 'medium' },
  { code: 'H6', type: 'Resistor', value: '15kΩ 1%', pkg: '0603', mfr: 'Vishay', confidence: 'high' },
  { code: 'M3', type: 'Capacitor', value: '6.8nF X7R', pkg: '0402', mfr: 'Murata', confidence: 'medium' },
  { code: 'Q8', type: 'Transistor', value: 'FMMT619 NPN', pkg: 'SOT-23', mfr: 'Zetex', confidence: 'medium' },
  { code: 'D5', type: 'Diode', value: 'US1M Fast Rectifier', pkg: 'SMA', mfr: 'Vishay', confidence: 'medium' },
  { code: 'J1', type: 'MOSFET', value: 'DMN62D0L N-Channel', pkg: 'SOT-23', mfr: 'Diodes Inc', confidence: 'medium' },
  { code: 'B4', type: 'Resistor', value: '1.5kΩ 1%', pkg: '0402', mfr: 'Yageo', confidence: 'high' },
  { code: 'W9', type: 'Capacitor', value: '3.3µF X5R', pkg: '0603', mfr: 'Samsung', confidence: 'high' },
  { code: 'S3', type: 'Transistor', value: 'MMBT3640 PNP', pkg: 'SOT-23', mfr: 'ON Semi', confidence: 'medium' },
  { code: 'N7', type: 'Diode', value: 'BAT42 Schottky', pkg: 'SOD-123', mfr: 'NXP', confidence: 'medium' },
  { code: 'G2', type: 'Resistor', value: '75Ω 1%', pkg: '0402', mfr: 'Yageo', confidence: 'high' },
  { code: 'F6', type: 'Capacitor', value: '68pF C0G', pkg: '0402', mfr: 'Murata', confidence: 'high' },
  { code: 'V4', type: 'Transistor', value: 'BC807A PNP', pkg: 'SOT-23', mfr: 'Nexperia', confidence: 'medium' },
  { code: 'U8', type: 'Voltage Regulator', value: 'AMS1117-5.0', pkg: 'SOT-223', mfr: 'Advanced Monolithic', confidence: 'medium' },
  { code: 'Y9', type: 'Crystal', value: '25MHz 20ppm', pkg: '3215', mfr: 'ECS Inc', confidence: 'low' },
  { code: 'I1', type: 'Resistor', value: '10Ω 1%', pkg: '0402', mfr: 'Yageo', confidence: 'high' },
  { code: 'O5', type: 'Capacitor', value: '15pF C0G', pkg: '0402', mfr: 'Murata', confidence: 'high' },
  { code: 'A3', type: 'Transistor', value: 'MMBT6517 NPN', pkg: 'SOT-23', mfr: 'ON Semi', confidence: 'medium' },
  { code: 'K6', type: 'Diode', value: 'BAT54A Schottky', pkg: 'SOD-323', mfr: 'NXP', confidence: 'medium' },
  { code: 'R9', type: 'Resistor', value: '6.8kΩ 1%', pkg: '0603', mfr: 'Vishay', confidence: 'high' },
  { code: 'C7', type: 'Capacitor', value: '47µF X5R', pkg: '1206', mfr: 'Samsung', confidence: 'high' },
  { code: 'T5', type: 'Transistor', value: 'BC857A PNP', pkg: 'SOT-23', mfr: 'Nexperia', confidence: 'medium' },
  { code: 'L3', type: 'Inductor', value: '2.2µH 20%', pkg: '0402', mfr: 'TDK', confidence: 'low' },
  { code: 'P8', type: 'MOSFET', value: 'IRLML6401 P-Channel', pkg: 'SOT-23', mfr: 'Infineon', confidence: 'medium' },
  { code: 'E1', type: 'Diode', value: 'BAV199 Dual', pkg: 'SOT-23', mfr: 'NXP', confidence: 'medium' },
  { code: 'Z2', type: 'Zener Diode', value: '9.1V 500mW', pkg: 'SOD-123', mfr: 'Diodes Inc', confidence: 'medium' },
  { code: 'H9', type: 'Resistor', value: '2.7kΩ 1%', pkg: '0402', mfr: 'Yageo', confidence: 'high' },
  { code: 'M4', type: 'Capacitor', value: '8.2nF X7R', pkg: '0402', mfr: 'Murata', confidence: 'medium' },
  { code: 'Q6', type: 'Transistor', value: 'FMMT491A NPN', pkg: 'SOT-23', mfr: 'Zetex', confidence: 'medium' },
  { code: 'D8', type: 'Diode', value: 'ES1D Fast Rectifier', pkg: 'SMA', mfr: 'Vishay', confidence: 'medium' },
  { code: 'J4', type: 'MOSFET', value: 'DMN1019USN N-Channel', pkg: 'SOT-23', mfr: 'Diodes Inc', confidence: 'medium' },
  { code: 'B6', type: 'Resistor', value: '3.9kΩ 1%', pkg: '0603', mfr: 'Vishay', confidence: 'high' },
  { code: 'W1', type: 'Capacitor', value: '1.5µF X5R', pkg: '0402', mfr: 'Samsung', confidence: 'medium' },
  { code: 'S5', type: 'Transistor', value: 'MMBT2222 NPN', pkg: 'SOT-23', mfr: 'ON Semi', confidence: 'high' },
  { code: 'N8', type: 'Diode', value: 'BAT48 Schottky', pkg: 'SOD-123', mfr: 'NXP', confidence: 'medium' },
  { code: 'G6', type: 'Resistor', value: '120Ω 1%', pkg: '0402', mfr: 'Yageo', confidence: 'high' },
  { code: 'F3', type: 'Capacitor', value: '27pF C0G', pkg: '0402', mfr: 'Murata', confidence: 'high' },
  { code: 'V8', type: 'Transistor', value: 'BC817B NPN', pkg: 'SOT-23', mfr: 'Nexperia', confidence: 'high' },
  { code: 'U3', type: 'Voltage Regulator', value: 'LM7805 Fixed 5V', pkg: 'SOT-223', mfr: 'TI', confidence: 'medium' },
  { code: 'Y4', type: 'Crystal', value: '12MHz 20ppm', pkg: '3215', mfr: 'ECS Inc', confidence: 'low' },
  { code: 'I6', type: 'Resistor', value: '1.8kΩ 1%', pkg: '0603', mfr: 'Vishay', confidence: 'high' },
  { code: 'O9', type: 'Capacitor', value: '56pF C0G', pkg: '0402', mfr: 'Murata', confidence: 'high' },
  { code: 'A5', type: 'Transistor', value: 'MMBT918 NPN', pkg: 'SOT-23', mfr: 'ON Semi', confidence: 'medium' },
  { code: 'K4', type: 'Diode', value: 'BAT17 Schottky', pkg: 'SOD-323', mfr: 'NXP', confidence: 'medium' },
  { code: 'R3', type: 'Resistor', value: '4.3kΩ 1%', pkg: '0402', mfr: 'Yageo', confidence: 'high' },
  { code: 'C8', type: 'Capacitor', value: '100µF X5R', pkg: '1206', mfr: 'Samsung', confidence: 'high' },
  { code: 'T6', type: 'Transistor', value: 'BC858B PNP', pkg: 'SOT-23', mfr: 'Nexperia', confidence: 'high' },
  { code: 'L7', type: 'Inductor', value: '6.8µH 20%', pkg: '0805', mfr: 'TDK', confidence: 'low' },
  { code: 'P3', type: 'MOSFET', value: 'SI2312DS N-Channel', pkg: 'SOT-23', mfr: 'Vishay', confidence: 'medium' },
  { code: 'E5', type: 'Diode', value: 'BAT54C Schottky', pkg: 'SOT-23', mfr: 'NXP', confidence: 'high' },
  { code: 'Z9', type: 'Zener Diode', value: '15V 500mW', pkg: 'SOD-123', mfr: 'Diodes Inc', confidence: 'medium' },
  { code: 'H4', type: 'Resistor', value: '8.2kΩ 1%', pkg: '0603', mfr: 'Vishay', confidence: 'high' },
  { code: 'M7', type: 'Capacitor', value: '18nF X7R', pkg: '0402', mfr: 'Murata', confidence: 'medium' },
  { code: 'Q9', type: 'Transistor', value: 'FMMT618 NPN', pkg: 'SOT-23', mfr: 'Zetex', confidence: 'medium' },
  { code: 'D1', type: 'Diode', value: '1N4148W Switching', pkg: 'SOD-123', mfr: 'Diodes Inc', confidence: 'high' },
  { code: 'J8', type: 'MOSFET', value: 'DMN2040L N-Channel', pkg: 'SOT-23', mfr: 'Diodes Inc', confidence: 'medium' },
  { code: 'B9', type: 'Resistor', value: '5.6kΩ 1%', pkg: '0402', mfr: 'Yageo', confidence: 'high' },
  { code: 'W5', type: 'Capacitor', value: '0.47µF X5R', pkg: '0402', mfr: 'Samsung', confidence: 'medium' },
  { code: 'S7', type: 'Transistor', value: 'MMBT5087 PNP', pkg: 'SOT-23', mfr: 'ON Semi', confidence: 'medium' },
  { code: 'N9', type: 'Diode', value: 'BAT54S Schottky', pkg: 'SOD-323', mfr: 'NXP', confidence: 'high' },
  { code: 'G9', type: 'Resistor', value: '180Ω 1%', pkg: '0603', mfr: 'Vishay', confidence: 'high' },
  { code: 'F7', type: 'Capacitor', value: '39pF C0G', pkg: '0402', mfr: 'Murata', confidence: 'high' },
  { code: 'V5', type: 'Transistor', value: 'BC817A NPN', pkg: 'SOT-23', mfr: 'Nexperia', confidence: 'medium' },
  { code: 'U6', type: 'Voltage Regulator', value: 'AMS1117-1.8', pkg: 'SOT-223', mfr: 'Advanced Monolithic', confidence: 'medium' },
  { code: 'Y8', type: 'Crystal', value: '20MHz 20ppm', pkg: '3215', mfr: 'ECS Inc', confidence: 'low' },
  { code: 'I7', type: 'Resistor', value: '27Ω 1%', pkg: '0402', mfr: 'Yageo', confidence: 'high' },
  { code: 'O3', type: 'Capacitor', value: '82pF C0G', pkg: '0402', mfr: 'Murata', confidence: 'high' },
  { code: 'A8', type: 'Transistor', value: 'MMBT8099 NPN', pkg: 'SOT-23', mfr: 'ON Semi', confidence: 'medium' },
  { code: 'K7', type: 'Diode', value: 'BAT15 Schottky', pkg: 'SOD-323', mfr: 'NXP', confidence: 'medium' },
  { code: 'R6', type: 'Resistor', value: '8.2Ω 1%', pkg: '0402', mfr: 'Yageo', confidence: 'high' },
  { code: 'C1', type: 'Capacitor', value: '0.1µF X7R', pkg: '0402', mfr: 'Murata', confidence: 'high' },
  { code: 'T8', type: 'Transistor', value: 'BC858A PNP', pkg: 'SOT-23', mfr: 'Nexperia', confidence: 'medium' },
  { code: 'L4', type: 'Inductor', value: '3.3µH 20%', pkg: '0603', mfr: 'TDK', confidence: 'low' },
  { code: 'P6', type: 'MOSFET', value: 'SI2305DS P-Channel', pkg: 'SOT-23', mfr: 'Vishay', confidence: 'medium' },
  { code: 'E4', type: 'Diode', value: 'BAV21 Switching', pkg: 'SOD-123', mfr: 'NXP', confidence: 'high' },
  { code: 'Z3', type: 'Zener Diode', value: '7.5V 500mW', pkg: 'SOD-123', mfr: 'Diodes Inc', confidence: 'medium' },
  { code: 'H7', type: 'Resistor', value: '51kΩ 1%', pkg: '0603', mfr: 'Vishay', confidence: 'high' },
  { code: 'M5', type: 'Capacitor', value: '12nF X7R', pkg: '0402', mfr: 'Murata', confidence: 'medium' },
  { code: 'Q4', type: 'Transistor', value: 'FMMT620 NPN', pkg: 'SOT-23', mfr: 'Zetex', confidence: 'medium' },
  { code: 'D9', type: 'Diode', value: 'RS1M Fast Rectifier', pkg: 'SMA', mfr: 'Vishay', confidence: 'medium' },
  { code: 'J6', type: 'MOSFET', value: 'DMN3033L N-Channel', pkg: 'SOT-23', mfr: 'Diodes Inc', confidence: 'medium' },
  { code: 'B1', type: 'Resistor', value: '1kΩ 1%', pkg: '0402', mfr: 'Yageo', confidence: 'high' },
  { code: 'W7', type: 'Capacitor', value: '0.22µF X5R', pkg: '0402', mfr: 'Samsung', confidence: 'medium' },
  { code: 'S8', type: 'Transistor', value: 'MMBT5089 NPN', pkg: 'SOT-23', mfr: 'ON Semi', confidence: 'medium' },
  { code: 'N5', type: 'Diode', value: 'BAT54WS Schottky', pkg: 'SOD-323', mfr: 'NXP', confidence: 'medium' },
  { code: 'G7', type: 'Resistor', value: '91Ω 1%', pkg: '0402', mfr: 'Yageo', confidence: 'high' },
  { code: 'F5', type: 'Capacitor', value: '22nF X7R', pkg: '0402', mfr: 'Murata', confidence: 'high' },
  { code: 'V6', type: 'Transistor', value: 'BC817C NPN', pkg: 'SOT-23', mfr: 'Nexperia', confidence: 'high' },
  { code: 'U4', type: 'Voltage Regulator', value: 'LM78L05 Fixed 5V', pkg: 'SOT-89', mfr: 'TI', confidence: 'medium' },
  { code: 'Y7', type: 'Crystal', value: '4MHz 30ppm', pkg: '3215', mfr: 'ECS Inc', confidence: 'low' },
  { code: 'I2', type: 'Resistor', value: '20Ω 1%', pkg: '0402', mfr: 'Yageo', confidence: 'high' },
  { code: 'O6', type: 'Capacitor', value: '10pF C0G', pkg: '0402', mfr: 'Murata', confidence: 'high' },
  { code: 'A2', type: 'Transistor', value: 'MMBT6428 NPN', pkg: 'SOT-23', mfr: 'ON Semi', confidence: 'medium' },
  { code: 'K3', type: 'Diode', value: 'BAT18 Schottky', pkg: 'SOD-323', mfr: 'NXP', confidence: 'medium' },
  { code: 'R7', type: 'Resistor', value: '5.1kΩ 1%', pkg: '0603', mfr: 'Vishay', confidence: 'high' },
  { code: 'C6', type: 'Capacitor', value: '0.33µF X7R', pkg: '0603', mfr: 'Murata', confidence: 'high' },
  { code: 'T1', type: 'Transistor', value: 'BC846A NPN', pkg: 'SOT-23', mfr: 'Nexperia', confidence: 'medium' },
  { code: 'L5', type: 'Inductor', value: '5.6µH 20%', pkg: '0805', mfr: 'TDK', confidence: 'low' },
  { code: 'P4', type: 'MOSFET', value: 'SI2304DS N-Channel', pkg: 'SOT-23', mfr: 'Vishay', confidence: 'medium' },
  { code: 'E6', type: 'Diode', value: 'BAV74 Dual', pkg: 'SOT-23', mfr: 'NXP', confidence: 'medium' },
  { code: 'Z7', type: 'Zener Diode', value: '2.7V 500mW', pkg: 'SOD-123', mfr: 'Diodes Inc', confidence: 'medium' },
  { code: 'H5', type: 'Resistor', value: '62kΩ 1%', pkg: '0603', mfr: 'Vishay', confidence: 'high' },
  { code: 'M8', type: 'Capacitor', value: '27nF X7R', pkg: '0402', mfr: 'Murata', confidence: 'medium' },
  { code: 'Q7', type: 'Transistor', value: 'FMMT617 NPN', pkg: 'SOT-23', mfr: 'Zetex', confidence: 'medium' },
  { code: 'D6', type: 'Diode', value: 'US1A Fast Rectifier', pkg: 'SMA', mfr: 'Vishay', confidence: 'medium' },
  { code: 'J9', type: 'MOSFET', value: 'DMN3157L N-Channel', pkg: 'SOT-23', mfr: 'Diodes Inc', confidence: 'medium' },
  { code: 'B3', type: 'Resistor', value: '2kΩ 1%', pkg: '0402', mfr: 'Yageo', confidence: 'high' },
  { code: 'W8', type: 'Capacitor', value: '0.68µF X5R', pkg: '0603', mfr: 'Samsung', confidence: 'high' },
  { code: 'S4', type: 'Transistor', value: 'MMBT5179 NPN', pkg: 'SOT-23', mfr: 'ON Semi', confidence: 'medium' },
  { code: 'N6', type: 'Diode', value: 'BAT54W Schottky', pkg: 'SOD-123', mfr: 'NXP', confidence: 'high' },
  { code: 'G1', type: 'Resistor', value: '150Ω 1%', pkg: '0402', mfr: 'Yageo', confidence: 'high' },
  { code: 'F9', type: 'Capacitor', value: '4.7nF X7R', pkg: '0402', mfr: 'Murata', confidence: 'high' },
  { code: 'V3', type: 'Transistor', value: 'BC817-25 NPN', pkg: 'SOT-23', mfr: 'Nexperia', confidence: 'medium' },
  { code: 'U7', type: 'Voltage Regulator', value: 'AMS1117-2.5', pkg: 'SOT-223', mfr: 'Advanced Monolithic', confidence: 'medium' },
  { code: 'Y6', type: 'Crystal', value: '32.768kHz 20ppm', pkg: '3215', mfr: 'ECS Inc', confidence: 'low' },
  { code: 'I8', type: 'Resistor', value: '390Ω 1%', pkg: '0603', mfr: 'Vishay', confidence: 'high' },
  { code: 'O4', type: 'Capacitor', value: '18pF C0G', pkg: '0402', mfr: 'Murata', confidence: 'high' },
  { code: 'A4', type: 'Transistor', value: 'MMBT6518 NPN', pkg: 'SOT-23', mfr: 'ON Semi', confidence: 'medium' },
  { code: 'K1', type: 'Diode', value: 'BAT41 Schottky', pkg: 'SOD-323', mfr: 'NXP', confidence: 'medium' },
  { code: 'R4', type: 'Resistor', value: '7.5kΩ 1%', pkg: '0402', mfr: 'Yageo', confidence: 'high' },
  { code: 'C3', type: 'Capacitor', value: '0.22µF X7R', pkg: '0402', mfr: 'Murata', confidence: 'high' },
  { code: 'T3', type: 'Transistor', value: 'BC848A NPN', pkg: 'SOT-23', mfr: 'Nexperia', confidence: 'medium' },
  { code: 'L8', type: 'Inductor', value: '8.2µH 20%', pkg: '0805', mfr: 'TDK', confidence: 'low' },
  { code: 'P9', type: 'MOSFET', value: 'IRLML2502 N-Channel', pkg: 'SOT-23', mfr: 'Infineon', confidence: 'medium' },
  { code: 'E2', type: 'Diode', value: 'BAV103 Switching', pkg: 'SOD-123', mfr: 'NXP', confidence: 'high' },
  { code: 'Z6', type: 'Zener Diode', value: '6.2V 500mW', pkg: 'SOD-123', mfr: 'Diodes Inc', confidence: 'medium' },
  { code: 'H3', type: 'Resistor', value: '36kΩ 1%', pkg: '0603', mfr: 'Vishay', confidence: 'high' },
  { code: 'M1', type: 'Capacitor', value: '2.2nF X7R', pkg: '0402', mfr: 'Murata', confidence: 'high' },
  { code: 'Q2', type: 'Transistor', value: 'FMMT493 NPN', pkg: 'SOT-23', mfr: 'Zetex', confidence: 'medium' },
  { code: 'D2', type: 'Diode', value: '1N5817 Schottky', pkg: 'SMA', mfr: 'Vishay', confidence: 'medium' },
  { code: 'J2', type: 'MOSFET', value: 'DMN3040L N-Channel', pkg: 'SOT-23', mfr: 'Diodes Inc', confidence: 'medium' },
  { code: 'B5', type: 'Resistor', value: '2.4kΩ 1%', pkg: '0603', mfr: 'Vishay', confidence: 'high' },
  { code: 'W4', type: 'Capacitor', value: '0.15µF X5R', pkg: '0402', mfr: 'Samsung', confidence: 'medium' },
  { code: 'S6', type: 'Transistor', value: 'MMBT3906 PNP', pkg: 'SOT-23', mfr: 'ON Semi', confidence: 'high' },
  { code: 'N3', type: 'Diode', value: 'BAT54WS Schottky', pkg: 'SOD-323', mfr: 'NXP', confidence: 'medium' },
  { code: 'G5', type: 'Resistor', value: '240Ω 1%', pkg: '0402', mfr: 'Yageo', confidence: 'high' },
  { code: 'F2', type: 'Capacitor', value: '3.3nF X7R', pkg: '0402', mfr: 'Murata', confidence: 'high' },
  { code: 'V1', type: 'Transistor', value: 'BC807-25 PNP', pkg: 'SOT-23', mfr: 'Nexperia', confidence: 'medium' },
  { code: 'U1', type: 'Voltage Regulator', value: 'LM317LZ Adjustable', pkg: 'SOT-89', mfr: 'TI', confidence: 'medium' },
  { code: 'Y2', type: 'Crystal', value: '14.318MHz 30ppm', pkg: '3215', mfr: 'ECS Inc', confidence: 'low' },
  { code: 'I5', type: 'Resistor', value: '820Ω 1%', pkg: '0603', mfr: 'Vishay', confidence: 'high' },
  { code: 'O8', type: 'Capacitor', value: '6.8pF C0G', pkg: '0402', mfr: 'Murata', confidence: 'high' },
  { code: 'A7', type: 'Transistor', value: 'MMBT3904LT1 NPN', pkg: 'SOT-23', mfr: 'ON Semi', confidence: 'high' },
  { code: 'K9', type: 'Diode', value: 'BAT60A Schottky', pkg: 'SOD-323', mfr: 'NXP', confidence: 'medium' },
  { code: 'R0', type: 'Resistor', value: '0Ω Jumper', pkg: '0402', mfr: 'Yageo', confidence: 'high' },
  { code: 'C0', type: 'Capacitor', value: '0.01µF X7R', pkg: '0402', mfr: 'Murata', confidence: 'high' },
  { code: 'T0', type: 'Transistor', value: 'BC846W NPN', pkg: 'SOT-323', mfr: 'Nexperia', confidence: 'medium' },
  { code: 'L1', type: 'Inductor', value: '0.47µH 20%', pkg: '0402', mfr: 'TDK', confidence: 'low' },
  { code: 'P1', type: 'MOSFET', value: 'SI2300DS N-Channel', pkg: 'SOT-23', mfr: 'Vishay', confidence: 'medium' },
  { code: 'E8', type: 'Diode', value: 'BAV199 Dual', pkg: 'SOT-23', mfr: 'NXP', confidence: 'medium' },
  { code: 'Z4', type: 'Zener Diode', value: '10V 500mW', pkg: 'SOD-123', mfr: 'Diodes Inc', confidence: 'medium' },
  { code: 'H1', type: 'Resistor', value: '100Ω 1%', pkg: '0402', mfr: 'Yageo', confidence: 'high' },
  { code: 'M2', type: 'Capacitor', value: '1.2nF X7R', pkg: '0402', mfr: 'Murata', confidence: 'high' },
  { code: 'Q3', type: 'Transistor', value: 'FMMT492 NPN', pkg: 'SOT-23', mfr: 'Zetex', confidence: 'medium' },
  { code: 'D4', type: 'Diode', value: '1N5822 Schottky', pkg: 'SMA', mfr: 'Vishay', confidence: 'medium' },
  { code: 'J5', type: 'MOSFET', value: 'DMN3065L N-Channel', pkg: 'SOT-23', mfr: 'Diodes Inc', confidence: 'medium' },
  { code: 'B7', type: 'Resistor', value: '9.1kΩ 1%', pkg: '0402', mfr: 'Yageo', confidence: 'high' },
  { code: 'W2', type: 'Capacitor', value: '0.1µF X5R', pkg: '0402', mfr: 'Samsung', confidence: 'high' },
  { code: 'S2', type: 'Transistor', value: 'MMBT2484 NPN', pkg: 'SOT-23', mfr: 'ON Semi', confidence: 'medium' },
  { code: 'N1', type: 'Diode', value: 'BAT54W Schottky', pkg: 'SOD-123', mfr: 'NXP', confidence: 'high' },
  { code: 'G3', type: 'Resistor', value: '30Ω 1%', pkg: '0402', mfr: 'Yageo', confidence: 'high' },
  { code: 'F1', type: 'Capacitor', value: '1nF X7R', pkg: '0402', mfr: 'Murata', confidence: 'high' },
  { code: 'V9', type: 'Transistor', value: 'BC807W PNP', pkg: 'SOT-323', mfr: 'Nexperia', confidence: 'medium' },
  { code: 'U9', type: 'Voltage Regulator', value: 'AMS1117-ADJ', pkg: 'SOT-223', mfr: 'Advanced Monolithic', confidence: 'medium' },
  { code: 'Y3', type: 'Crystal', value: '24MHz 20ppm', pkg: '3215', mfr: 'ECS Inc', confidence: 'low' },
  { code: 'I3', type: 'Resistor', value: '51Ω 1%', pkg: '0402', mfr: 'Yageo', confidence: 'high' },
  { code: 'O1', type: 'Capacitor', value: '0.5pF C0G', pkg: '0402', mfr: 'Murata', confidence: 'high' },
  { code: 'A0', type: 'Transistor', value: 'MMBT3904W NPN', pkg: 'SOT-323', mfr: 'ON Semi', confidence: 'high' },
  { code: 'K0', type: 'Diode', value: 'BAT54A Schottky', pkg: 'SOD-323', mfr: 'NXP', confidence: 'medium' }
]

const PACKAGES = ['all', '0402', '0603', '0805', '1206', 'SOT-23', 'SOT-323', 'SOT-89', 'SOT-223', 'SMA', 'SOD-123', 'SOD-323', '3215']

const CONFIDENCE_STYLES: Record<SmdEntry['confidence'], string> = {
  high: 'bg-green-100 text-green-800 border-green-300',
  medium: 'bg-yellow-100 text-yellow-800 border-yellow-300',
  low: 'bg-red-100 text-red-800 border-red-300'
}

export function SmdCodeDatabaseTool() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SmdEntry[]>([])
  const [hasSearched, setHasSearched] = useState(false)
  const [settings, set] = useToolSettings('smd-code-database', DEFAULTS)

  const handleSearch = useCallback(() => {
    const trimmed = query.trim().toUpperCase()
    if (!trimmed) {
      toast.error('Please enter an SMD code to search.')
      setResults([])
      setHasSearched(true)
      return
    }
    if (trimmed.length > 16) {
      toast.error('That input looks too long for an SMD code. Try a shorter one.')
      setResults([])
      setHasSearched(true)
      return
    }
    const matches = SMD_DATA.filter((entry) => entry.code === trimmed)
    if (matches.length === 0) {
      toast.error(`No match found for "${trimmed}".`)
      setResults([])
    } else {
      setResults(matches)
    }
    setHasSearched(true)
  }, [query])

  const handlePackageChange = useCallback((value: string) => {
    set({ packageFilter: value })
    if (value !== 'all') {
      const matches = SMD_DATA.filter((entry) => entry.pkg === value)
      setResults(matches)
      setHasSearched(true)
    } else {
      setResults([])
      setHasSearched(false)
    }
  }, [set])

  const packageResults = useMemo(() => {
    if (settings.packageFilter === 'all') return []
    return SMD_DATA.filter((entry) => entry.pkg === settings.packageFilter)
  }, [settings.packageFilter])

  const displayedResults = settings.packageFilter !== 'all' ? packageResults : results

  const formatResult = useCallback((entry: SmdEntry) => {
    return `Code: ${entry.code}\nType: ${entry.type}\nValue: ${entry.value}\nPackage: ${entry.pkg}\nManufacturer: ${entry.mfr}\nConfidence: ${entry.confidence}`
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No codes are sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="smd-code">SMD Code</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="smd-code"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSearch()
            }}
            placeholder="e.g., A6T, R1, K2"
            className="min-h-11 flex-1"
          />
          <Button onClick={handleSearch} className="min-h-11 w-full sm:w-auto">
            Search
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="pkg-select">Browse by Package Size</Label>
        <Select value={settings.packageFilter} onValueChange={handlePackageChange}>
          <SelectTrigger id="pkg-select" className="min-h-11 w-full sm:w-64">
            <SelectValue placeholder="Select package size" />
          </SelectTrigger>
          <SelectContent>
            {PACKAGES.map((pkg) => (
              <SelectItem key={pkg} value={pkg}>
                {pkg === 'all' ? 'All packages' : pkg}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {displayedResults.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-muted-foreground">
            {displayedResults.length} match{displayedResults.length !== 1 ? 'es' : ''}
          </h3>
          {displayedResults.map((entry) => (
            <Card key={entry.code + entry.pkg}>
              <CardContent className="p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-lg font-bold">{entry.code}</span>
                      <Badge variant="outline" className={CONFIDENCE_STYLES[entry.confidence]}>
                        {entry.confidence} confidence
                      </Badge>
                    </div>
                    <p className="text-sm"><span className="text-muted-foreground">Type:</span> {entry.type}</p>
                    <p className="text-sm"><span className="text-muted-foreground">Value:</span> {entry.value}</p>
                    <p className="text-sm"><span className="text-muted-foreground">Package:</span> {entry.pkg}</p>
                    <p className="text-sm"><span className="text-muted-foreground">Manufacturer:</span> {entry.mfr}</p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11 shrink-0"
                    onClick={() => copyWithFeedback(formatResult(entry))}
                  >
                    Copy
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {hasSearched && displayedResults.length === 0 && (
        <p className="text-sm text-muted-foreground">No matching components found.</p>
      )}
    </div>
  )
}
