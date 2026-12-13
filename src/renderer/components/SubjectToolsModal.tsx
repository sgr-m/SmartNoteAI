/**
 * SubjectToolsModal — Subject-Specific Teaching Platform (Section 16)
 * Unifies Mathematics, Physics, Chemistry, Computer Science, Digital Logic, Flowcharts, and General Teaching
 * Powered by the independent Subject Modules and shared SubjectRegistry.
 */

import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { SubjectRegistry } from '../services/subjectModules';
import { SubjectId, SubjectTool } from '../services/subjectRegistry/types';
import { ScientificCalculatorModal } from './subjectModals/ScientificCalculatorModal';
import { PeriodicTableModal } from './subjectModals/PeriodicTableModal';
import { FunctionPlotterModal } from './subjectModals/FunctionPlotterModal';
import { EquationBalancerModal } from './subjectModals/EquationBalancerModal';
import { TruthTableModal } from './subjectModals/TruthTableModal';
import { LogicGateModal } from './subjectModals/LogicGateModal';
import { AngleConstructionModal } from './subjectModals/AngleConstructionModal';
import { CartesianPlaneModal } from './subjectModals/CartesianPlaneModal';
import { Cartesian3DPlaneModal } from './subjectModals/Cartesian3DPlaneModal';
import { NumberLineModal } from './subjectModals/NumberLineModal';
import { Geometry3DModal } from './subjectModals/Geometry3DModal';
import { ResistorModal } from './subjectModals/ResistorModal';
import { CircuitDiagramModal } from './subjectModals/CircuitDiagramModal';
import { ForceVectorModal } from './subjectModals/ForceVectorModal';
import { FreeBodyDiagramModal } from './subjectModals/FreeBodyDiagramModal';
import { MotionDiagramModal } from './subjectModals/MotionDiagramModal';
import { ElementCardModal } from './subjectModals/ElementCardModal';
import { BohrModelModal } from './subjectModals/BohrModelModal';
import { LabApparatusModal, ApparatusMode } from './subjectModals/LabApparatusModal';
import { CodeEditorModal } from './subjectModals/CodeEditorModal';
import { PseudocodeModal } from './subjectModals/PseudocodeModal';
import { FlowchartBuilderModal } from './subjectModals/FlowchartBuilderModal';
import { TraceTableModal } from './subjectModals/TraceTableModal';
import { CallStackModal } from './subjectModals/CallStackModal';
import { MemoryLayoutModal } from './subjectModals/MemoryLayoutModal';
import { LinkedListModal } from './subjectModals/LinkedListModal';
import { TreeGraphModal } from './subjectModals/TreeGraphModal';
import { SortingSearchingModal } from './subjectModals/SortingSearchingModal';
import { DatabaseTableModal } from './subjectModals/DatabaseTableModal';
import { CpuArchModal } from './subjectModals/CpuArchModal';
import { InstructionCycleModal } from './subjectModals/InstructionCycleModal';
import { NetworkTopologyModal } from './subjectModals/NetworkTopologyModal';
import { KarnaughMapModal } from './subjectModals/KarnaughMapModal';
import { DigitalCircuitModal } from './subjectModals/DigitalCircuitModal';
import { HierarchyChartModal } from './subjectModals/HierarchyChartModal';
import { MindmapModal } from './subjectModals/MindmapModal';
import { TimelineModal } from './subjectModals/TimelineModal';
import { ProcessChartModal } from './subjectModals/ProcessChartModal';
import { GeographyResourceCentreModal } from './geography/GeographyResourceCentreModal';
import { GeographyAtlasModal } from './geography/GeographyAtlasModal';
import { Globe3DModal } from './geography/Globe3DModal';
import { GisThematicModal } from './geography/GisThematicModal';
import { Solid3DType } from '../engine/geometry3DMath';
import { executeAddMultipleObjects } from '../services/subjectModules/commonHelpers';
import { isWebDemoMode } from '../utils/webDemoMode';
import './SubjectToolsModal.css';

const WEB_DEMO_EXCLUDED_GEO_TOOLS = new Set([
  'geo-tool-resource-centre',
  'geo-tool-india-political',
  'geo-tool-soi-toposheets',
  'geo-tool-topo-symbols',
  'geo-tool-india-outline-worksheet',
]);

const WEB_DEMO_EXCLUDED_GEO_MODALS = new Set([
  'geographyResourceCentre',
  'geographyOutlineMaps',
  'geographyAtlas',
  'topographicalViewer',
]);

interface SubjectToolsModalProps {
  onClose: () => void;
}

export function SubjectToolsModal({ onClose }: SubjectToolsModalProps): React.ReactElement {
  const webDemo = isWebDemoMode();
  const { docState, docDispatch, commandSystem } = useAppContext();
  const [activeSubject, setActiveSubject] = useState<SubjectId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Submodal States
  const [activeSubmodal, setActiveSubmodal] = useState<
    | 'calculator'
    | 'periodicTable'
    | 'elementCard'
    | 'bohrModel'
    | 'labApparatus'
    | 'functionPlotter'
    | 'equationBalancer'
    | 'truthTable'
    | 'logicGate'
    | 'karnaughMap'
    | 'digitalCircuit'
    | 'angleConstruction'
    | 'cartesianPlane'
    | 'cartesian3DPlane'
    | 'numberLine'
    | 'geometry3D'
    | 'resistor'
    | 'circuitDiagram'
    | 'forceVector'
    | 'resultantForce'
    | 'freeBodyDiagram'
    | 'motionDiagram'
    | 'codeEditor'
    | 'pseudocodeEditor'
    | 'flowchartBuilder'
    | 'traceTable'
    | 'callStack'
    | 'memoryLayout'
    | 'linkedList'
    | 'treeGraph'
    | 'sortingSearching'
    | 'databaseTable'
    | 'cpuArchitecture'
    | 'instructionCycle'
    | 'networkTopology'
    | 'hierarchyChart'
    | 'mindmap'
    | 'timeline'
    | 'processChart'
    | 'geographyResourceCentre'
    | 'geographyOutlineMaps'
    | 'geographyAtlas'
    | 'topographicalViewer'
    | 'globe3DModal'
    | 'gisThematicLab'
    | null
  >(null);
  const [bridgePseudocode, setBridgePseudocode] = useState<string>('');
  const [bridgeTitle, setBridgeTitle] = useState<string>('');
  const [selectedSolidType, setSelectedSolidType] = useState<Solid3DType>('cube');
  const [resistorMode, setResistorMode] = useState<'resistor' | 'rheostat'>('resistor');
  const [circuitMode, setCircuitMode] = useState<'seriesCircuit' | 'parallelCircuit'>('seriesCircuit');
  const [apparatusMode, setApparatusMode] = useState<ApparatusMode>('beaker');
  const [digitalCircuitMode, setDigitalCircuitMode] = useState<'mux' | 'adder' | 'flipflop' | 'counter'>('mux');

  const handleSubmodalClose = () => {
    setActiveSubmodal(null);
    onClose();
  };

  const handleSubmodalInsertSuccess = () => {
    setActiveSubmodal(null);
    onClose();
  };

  const currentPageIndex = docState.currentPageIndex;

  const subjects = SubjectRegistry.getAllModules().filter((m) => (m.id as string) !== 'generalTeaching');

  // Filter tools based on active tab and query (excluding Survey of India & Topographical maps in Web Demo)
  const allTools = SubjectRegistry.getAllTools().filter((t) => {
    if ((t.subjectId as string) === 'generalTeaching') return false;
    if (
      webDemo &&
      (WEB_DEMO_EXCLUDED_GEO_TOOLS.has(t.id) ||
        (t.interactiveModal && WEB_DEMO_EXCLUDED_GEO_MODALS.has(t.interactiveModal)))
    ) {
      return false;
    }
    return true;
  });
  const cleanQuery = searchQuery.trim().toLowerCase();

  const displayedTools = allTools.filter((t) => {
    // If user has typed a search query, search globally across ALL subjects
    if (cleanQuery.length > 0) {
      return (
        t.name.toLowerCase().includes(cleanQuery) ||
        t.description.toLowerCase().includes(cleanQuery) ||
        t.category.toLowerCase().includes(cleanQuery) ||
        t.subjectId.toLowerCase().includes(cleanQuery) ||
        t.tags?.some((tag) => tag.toLowerCase().includes(cleanQuery))
      );
    }
    // Otherwise filter by selected subject tab
    if (activeSubject !== 'all' && t.subjectId !== activeSubject) return false;
    return true;
  });

  const handleToolClick = (tool: SubjectTool) => {
    if (
      webDemo &&
      (WEB_DEMO_EXCLUDED_GEO_TOOLS.has(tool.id) ||
        (tool.interactiveModal && WEB_DEMO_EXCLUDED_GEO_MODALS.has(tool.interactiveModal)))
    ) {
      window.dispatchEvent(
        new CustomEvent('smartboard:web-demo-upgrade', {
          detail: {
            featureName: 'Survey of India & Topographical Maps',
            featureDescription:
              'Official Survey of India maps and 1:50,000 Topographical Open Series Sheets are included exclusively in the Windows Desktop App.',
          },
        })
      );
      return;
    }
    if (tool.interactiveModal) {
      switch (tool.interactiveModal) {
        case 'calculator':
          setActiveSubmodal('calculator');
          return;
        case 'periodicTable':
          setActiveSubmodal('periodicTable');
          return;
        case 'elementCard':
          setActiveSubmodal('elementCard');
          return;
        case 'bohrModel':
          setActiveSubmodal('bohrModel');
          return;
        case 'labApparatus': {
          let aMode: ApparatusMode = 'beaker';
          if (tool.id.includes('flask')) aMode = 'flask';
          else if (tool.id.includes('burner')) aMode = 'bunsenBurner';
          else if (tool.id.includes('testtube')) aMode = 'testTubeRack';
          setApparatusMode(aMode);
          setActiveSubmodal('labApparatus');
          return;
        }
        case 'functionPlotter':
          setActiveSubmodal('functionPlotter');
          return;
        case 'equationBalancer':
          setActiveSubmodal('equationBalancer');
          return;
        case 'truthTable':
          setActiveSubmodal('truthTable');
          return;
        case 'logicGate':
          setActiveSubmodal('logicGate');
          return;
        case 'digitalCircuit': {
          let mode: 'mux' | 'adder' | 'flipflop' | 'counter' = 'mux';
          if (tool.id.includes('adder')) mode = 'adder';
          else if (tool.id.includes('flip-flop')) mode = 'flipflop';
          else if (tool.id.includes('counter') || tool.id.includes('register')) mode = 'counter';
          setDigitalCircuitMode(mode);
          setActiveSubmodal('digitalCircuit');
          return;
        }
        case 'karnaughMap':
          setActiveSubmodal('karnaughMap');
          return;
        case 'angleConstruction':
          setActiveSubmodal('angleConstruction');
          return;
        case 'cartesianPlane':
          setActiveSubmodal('cartesianPlane');
          return;
        case 'cartesian3DPlane':
          setActiveSubmodal('cartesian3DPlane');
          return;
        case 'numberLine':
          setActiveSubmodal('numberLine');
          return;
        case 'geometry3D': {
          let sType: Solid3DType = 'cube';
          if (tool.id.includes('pyramid')) sType = 'pyramid';
          else if (tool.id.includes('cylinder')) sType = 'cylinder';
          else if (tool.id.includes('sphere')) sType = 'sphere';
          else if (tool.id.includes('cone')) sType = 'cone';
          else if (tool.id.includes('prism')) sType = 'prism';
          setSelectedSolidType(sType);
          setActiveSubmodal('geometry3D');
          return;
        }
        case 'resistor':
          setResistorMode(tool.id.includes('rheostat') ? 'rheostat' : 'resistor');
          setActiveSubmodal('resistor');
          return;
        case 'circuitDiagram':
          setCircuitMode(tool.id.includes('parallel') ? 'parallelCircuit' : 'seriesCircuit');
          setActiveSubmodal('circuitDiagram');
          return;
        case 'forceVector':
          setActiveSubmodal('forceVector');
          return;
        case 'resultantForce':
          setActiveSubmodal('resultantForce');
          return;
        case 'freeBodyDiagram':
          setActiveSubmodal('freeBodyDiagram');
          return;
        case 'motionDiagram':
          setActiveSubmodal('motionDiagram');
          return;
        case 'codeEditor':
          setActiveSubmodal('codeEditor');
          return;
        case 'pseudocodeEditor':
          setActiveSubmodal('pseudocodeEditor');
          return;
        case 'flowchartBuilder':
          setBridgePseudocode('');
          setBridgeTitle('');
          setActiveSubmodal('flowchartBuilder');
          return;
        case 'traceTable':
          setActiveSubmodal('traceTable');
          return;
        case 'callStack':
          setActiveSubmodal('callStack');
          return;
        case 'memoryLayout':
          setActiveSubmodal('memoryLayout');
          return;
        case 'linkedList':
          setActiveSubmodal('linkedList');
          return;
        case 'treeGraph':
          setActiveSubmodal('treeGraph');
          return;
        case 'sortingSearching':
          setActiveSubmodal('sortingSearching');
          return;
        case 'databaseTable':
          setActiveSubmodal('databaseTable');
          return;
        case 'cpuArchitecture':
          setActiveSubmodal('cpuArchitecture');
          return;
        case 'instructionCycle':
          setActiveSubmodal('instructionCycle');
          return;
        case 'networkTopology':
          setActiveSubmodal('networkTopology');
          return;
        case 'hierarchyChart':
          setActiveSubmodal('hierarchyChart');
          return;
        case 'mindmap':
          setActiveSubmodal('mindmap');
          return;
        case 'timeline':
          setActiveSubmodal('timeline');
          return;
        case 'processChart':
          setActiveSubmodal('processChart');
          return;
        case 'geographyResourceCentre':
          setActiveSubmodal('geographyResourceCentre');
          return;
        case 'geographyOutlineMaps':
          setActiveSubmodal('geographyOutlineMaps');
          return;
        case 'geographyAtlas':
          setActiveSubmodal('geographyAtlas');
          return;
        case 'topographicalViewer':
          setActiveSubmodal('geographyResourceCentre');
          return;
        case 'globe3DModal':
          setActiveSubmodal('globe3DModal');
          return;
        case 'gisThematicLab':
          setActiveSubmodal('gisThematicLab');
          return;
      }
    }

    // Direct execution onto whiteboard
    tool.execute({
      pageIndex: currentPageIndex,
      dispatch: docDispatch,
      commandSystem,
      viewportCenter: { x: 300, y: 240 },
    });
    onClose();
  };

  const currentPage = docState.lesson.pages[currentPageIndex];
  const boardBgColor = currentPage?.background?.color || '#1b4332';

  return (
    <>
      {/* Subject Tools Windows 10 Start Menu Side Panel - ONLY shown when no submodal is active */}
      {!activeSubmodal && (
        <div
          className="subject-tools-overlay win10-panel-overlay"
          style={{ '--board-bg-color': boardBgColor } as React.CSSProperties}
          onClick={onClose}
        >
        <div
          className="subject-tools-win10-panel"
          style={{ '--board-bg-color': boardBgColor } as React.CSSProperties}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Left Rail: Subject Navigation List (Windows 10 Start Menu style) */}
          <div className="win10-subject-sidebar">
            <div className="win10-sidebar-header">
              <span className="win10-sidebar-icon">📚</span>
              <div className="win10-sidebar-brand">
                <span className="win10-brand-title">Subject Hub</span>
                <span className="win10-brand-subtitle">Curriculum STEM Tools</span>
              </div>
            </div>

            <div className="win10-subject-list">
              <button
                className={`win10-subject-btn ${activeSubject === 'all' && !searchQuery ? 'active' : ''}`}
                onClick={() => {
                  setActiveSubject('all');
                  setSearchQuery('');
                }}
              >
                <span className="win10-subject-btn-icon">🌟</span>
                <span className="win10-subject-btn-label">All Subjects</span>
                {activeSubject === 'all' && !searchQuery && <div className="win10-active-bar" />}
              </button>

              {subjects.map((sub) => (
                <button
                  key={sub.id}
                  className={`win10-subject-btn ${activeSubject === sub.id && !searchQuery ? 'active' : ''}`}
                  onClick={() => {
                    setActiveSubject(sub.id);
                    setSearchQuery('');
                  }}
                >
                  <span className="win10-subject-btn-icon">{sub.icon}</span>
                  <span className="win10-subject-btn-label">{sub.name}</span>
                  {activeSubject === sub.id && !searchQuery && <div className="win10-active-bar" />}
                </button>
              ))}
            </div>
          </div>

          {/* Right Area: Header, Search, Category Info, and 3-Tile Grid */}
          <div className="win10-content-area">
            {/* Header & Global Search Bar */}
            <div className="win10-header-bar">
              <div className="win10-search-container">
                <span className="win10-search-icon">🔍</span>
                <input
                  type="text"
                  className="win10-search-input"
                  placeholder="Search tools, formulas, diagrams (e.g. Ruler, Ohm, Bohr, Tree, AND gate)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  autoFocus
                />
                {searchQuery && (
                  <button
                    className="win10-search-clear-btn"
                    onClick={() => setSearchQuery('')}
                    title="Clear search"
                  >
                    ✕
                  </button>
                )}
              </div>
              <button className="win10-close-btn" onClick={onClose} aria-label="Close" title="Close Panel">
                ✕
              </button>
            </div>

            {/* Subheader / Status Info */}
            <div className="win10-category-banner">
              <div className="win10-category-meta">
                <h3 className="win10-category-title">
                  {searchQuery.trim()
                    ? `Search Results for "${searchQuery}"`
                    : activeSubject === 'all'
                    ? 'All Teaching Resources'
                    : subjects.find((s) => s.id === activeSubject)?.name || 'Subject Tools'}
                </h3>
                <span className="win10-category-count">
                  {displayedTools.length} {displayedTools.length === 1 ? 'tool' : 'tools'} available
                </span>
              </div>
            </div>

            {/* Scrollable Body with 3 Tiles Per Row */}
            <div className="win10-tools-scrollbox">
              {activeSubject === 'geography' && !searchQuery && !webDemo && (
                <div className="win10-geography-banner">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <span style={{ fontSize: '32px' }}>🌍</span>
                    <div>
                      <strong style={{ fontSize: '15px', display: 'block', color: '#38bdf8' }}>
                        Geography Resource Centre
                      </strong>
                      <span style={{ fontSize: '12px', color: '#cbd5e1' }}>
                        Official Survey of India maps, Topography, River Basins, 3D Globe & Outline Maps
                      </span>
                    </div>
                  </div>
                  <button
                    className="win10-geo-open-btn"
                    onClick={() => setActiveSubmodal('geographyResourceCentre')}
                  >
                    Open Resource Centre ↗
                  </button>
                </div>
              )}

              {activeSubject === 'geography' && !searchQuery && webDemo && (
                <div className="win10-geography-banner">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <span style={{ fontSize: '28px' }}>🌍</span>
                    <div>
                      <strong style={{ fontSize: '14px', display: 'block', color: '#38bdf8' }}>
                        Interactive 3D Earth &amp; Globe Lab (Online Edition)
                      </strong>
                      <span style={{ fontSize: '12px', color: '#cbd5e1' }}>
                        Official Survey of India Political/Physical/Outline Maps &amp; Topographical Sheets are available in the Windows Desktop App.
                      </span>
                    </div>
                  </div>
                  <button
                    className="win10-geo-open-btn"
                    onClick={() => {
                      window.dispatchEvent(
                        new CustomEvent('smartboard:web-demo-upgrade', {
                          detail: {
                            featureName: 'Survey of India & Topographical Maps',
                            featureDescription:
                              'Explore offline Survey of India maps, district boundaries, and 1:50,000 topographical sheets in the Windows Desktop App.',
                          },
                        })
                      );
                    }}
                  >
                    Desktop App ↗
                  </button>
                </div>
              )}

              <div className="win10-tools-grid-3col">
                {displayedTools.map((tool) => (
                  <div
                    key={tool.id}
                    className="win10-tool-tile"
                    onClick={() => handleToolClick(tool)}
                    title={tool.description}
                  >
                    <div className="win10-tile-top">
                      <span className="win10-tile-icon">{tool.icon}</span>
                      {tool.badge && <span className="win10-tile-badge">{tool.badge}</span>}
                    </div>
                    <h4 className="win10-tile-title">{tool.name}</h4>
                    <p className="win10-tile-desc">{tool.description}</p>
                    <div className="win10-tile-bottom">
                      <span className="win10-tile-action">
                        {tool.interactiveModal ? 'Open Tool ↗' : '+ Insert on Board'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {displayedTools.length === 0 && (
                <div className="win10-no-tools">
                  <span style={{ fontSize: '36px' }}>🔍</span>
                  <p style={{ margin: '12px 0 6px', fontSize: '14px', color: '#94a3b8' }}>
                    No subject tools found matching "{searchQuery}".
                  </p>
                  <button className="win10-clear-filter-btn" onClick={() => setSearchQuery('')}>
                    Show All Tools
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Interactive Submodals */}
      {activeSubmodal === 'calculator' && (
        <ScientificCalculatorModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'periodicTable' && (
        <PeriodicTableModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'functionPlotter' && (
        <FunctionPlotterModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'equationBalancer' && (
        <EquationBalancerModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'logicGate' && (
        <LogicGateModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'truthTable' && (
        <TruthTableModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'karnaughMap' && (
        <KarnaughMapModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'angleConstruction' && (
        <AngleConstructionModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'cartesianPlane' && (
        <CartesianPlaneModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'cartesian3DPlane' && (
        <Cartesian3DPlaneModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'numberLine' && (
        <NumberLineModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'geometry3D' && (
        <Geometry3DModal
          defaultSolid={selectedSolidType}
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'resistor' && (
        <ResistorModal
          defaultMode={resistorMode}
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'circuitDiagram' && (
        <CircuitDiagramModal
          defaultMode={circuitMode}
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'forceVector' && (
        <ForceVectorModal
          defaultMode="forceVector"
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'resultantForce' && (
        <ForceVectorModal
          defaultMode="resultantForce"
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'freeBodyDiagram' && (
        <FreeBodyDiagramModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'motionDiagram' && (
        <MotionDiagramModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'elementCard' && (
        <ElementCardModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'bohrModel' && (
        <BohrModelModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'labApparatus' && (
        <LabApparatusModal
          defaultMode={apparatusMode}
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'codeEditor' && (
        <CodeEditorModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'pseudocodeEditor' && (
        <PseudocodeModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
          onConvertToFlowchart={(pseudo, title) => {
            setBridgePseudocode(pseudo);
            setBridgeTitle(title);
            setActiveSubmodal('flowchartBuilder');
          }}
        />
      )}
      {activeSubmodal === 'flowchartBuilder' && (
        <FlowchartBuilderModal
          initialPseudocode={bridgePseudocode || undefined}
          initialTitle={bridgeTitle || undefined}
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'traceTable' && (
        <TraceTableModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'callStack' && (
        <CallStackModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'memoryLayout' && (
        <MemoryLayoutModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'linkedList' && (
        <LinkedListModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'treeGraph' && (
        <TreeGraphModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'sortingSearching' && (
        <SortingSearchingModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'databaseTable' && (
        <DatabaseTableModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'cpuArchitecture' && (
        <CpuArchModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'instructionCycle' && (
        <InstructionCycleModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'networkTopology' && (
        <NetworkTopologyModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'digitalCircuit' && (
        <DigitalCircuitModal
          defaultMode={digitalCircuitMode}
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'hierarchyChart' && (
        <HierarchyChartModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'mindmap' && (
        <MindmapModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'timeline' && (
        <TimelineModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'processChart' && (
        <ProcessChartModal
          onClose={handleSubmodalClose}
          onInsertSuccess={handleSubmodalInsertSuccess}
        />
      )}
      {activeSubmodal === 'geographyResourceCentre' && (
        <GeographyResourceCentreModal
          onClose={handleSubmodalClose}
          onOpenAtlas={() => setActiveSubmodal('geographyAtlas')}
          onOpenGlobe={() => setActiveSubmodal('globe3DModal')}
          onOpenGisLab={() => setActiveSubmodal('gisThematicLab')}
        />
      )}
      {activeSubmodal === 'geographyOutlineMaps' && (
        <GeographyResourceCentreModal
          onlyOutlineMaps={true}
          onClose={handleSubmodalClose}
        />
      )}
      {activeSubmodal === 'geographyAtlas' && (
        <GeographyAtlasModal
          onClose={handleSubmodalClose}
        />
      )}
      {activeSubmodal === 'globe3DModal' && (
        <Globe3DModal
          onClose={handleSubmodalClose}
        />
      )}
      {activeSubmodal === 'gisThematicLab' && (
        <GisThematicModal
          onClose={handleSubmodalClose}
        />
      )}
    </>
  );
}
