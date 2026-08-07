# Smart Manufacturing Execution System (SMES)

## Generalized Hardware Integration & Workflow Engine Architecture

---

## 1. Executive Summary

This platform is a **multi-tenant, hardware-agnostic Manufacturing Execution System (MES)** and **Tool Management Engine**. It replaces rigid, single-vendor factory software by decoupling machine hardware from business logic. Through a **Hardware Abstraction Layer (HAL)** and a **Dynamic Finite State Machine (FSM)**, any factory can onboard custom hardware, configure custom lifecycle steps, enforce role-based approvals, and track tool usage in real time.

---

## 2. High-Level Architecture

```mermaid
graph TD
    subgraph Layer1 [Hardware & Equipment]
        A1[CNC Machines]
        A2[Tool Presetters]
        A3[Quality Scanners]
        A4[ERP / CAD / CAM Systems]
    end

    subgraph Layer2 [Hardware Abstraction Layer - HAL]
        B1[Protocol Adapters: OPC UA / MQTT / Modbus / REST]
        B2[Event Normalizer & Payload Validation]
    end

    subgraph Layer3 [Event Bus & State Engine]
        C1[Event Stream / Message Broker]
        C2[Dynamic State Machine Engine]
        C3[RBAC & Approval Gatekeeper]
        C4[AI Analytics & Tool Life Engine]
    end

    subgraph Layer4 [Multi-Tenant UI Layer]
        D1[Super Admin Portal]
        D2[Tenant Config Studio]
        D3[Shop Floor Operator Tablet App]
    end

    A1 & A2 & A3 & A4 --> B1
    B1 --> B2
    B2 --> C1
    C1 --> C2
    C2 <--> C3
    C2 <--> C4
    C2 <--> D1 & D2 & D3

```

---

## 3. UI Portals & Navigation Structure

| Portal           | User Role                 | Key Features                                                                                              |
| ---------------- | ------------------------- | --------------------------------------------------------------------------------------------------------- |
| **Super Admin**  | Platform Owner / Support  | Tenant Management, Subscription Billing, Global Protocol Adapter Registry, Platform Diagnostics           |
| **Tenant Admin** | Factory Manager, PPC Lead | Drag-and-Drop Workflow Builder, Device Calibration Registry, User Roles & RBAC, OEE & Tool Life Analytics |

|
| **Shop Floor / Station UI** | Machine Operators, Quality Inspectors | Active Station Work Orders, Touch-friendly Step Execution, QR Code Scanning, Live Machine Telemetry

|

---

## 4. End-to-End Master Workflow (State Machine)

```mermaid
stateDiagram-v2
    [*] --> OrderDraft
    OrderDraft --> FeasibilityCheck

    state FeasibilityCheck {
        [*] --> EngineeringReview
        EngineeringReview --> Approved: Drawing & Material Validated
        EngineeringReview --> Rejected: Infeasible
    }

    Rejected --> [*]
    Approved --> CostEstimation
    CostEstimation --> CustomerApproval
    CustomerApproval --> WorkOrderReleased

    state ResourcePreparation {
        [*] --> ToolPrep
        [*] --> MaterialProcurement
        ToolPrep --> PresetterMeasurement: Assembly Ready
        PresetterMeasurement --> ToolReady: HAL Event (Offsets Sent)
        MaterialProcurement --> MaterialReady: Inventory Reserved
    }

    WorkOrderReleased --> ResourcePreparation

    state GatekeeperCheck <<choice>>
    ResourcePreparation --> GatekeeperCheck
    GatekeeperCheck --> MachiningRunning: Tools & Materials Confirmed
    GatekeeperCheck --> ResourcePreparation: Waiting on Prerequisites

    state MachiningRunning {
        [*] --> TelemetryStream
        TelemetryStream --> AnomalyAlert: Tool Wear / Chatter Detected
        TelemetryStream --> CycleCompleted: G-Code Execution Finished
    }

    MachiningRunning --> QualityInspection

    state QualityInspection {
        [*] --> DimensionalCheck
        DimensionalCheck --> Pass: Tolerance Approved
        DimensionalCheck --> Rework: Minor Defect
        DimensionalCheck --> Scrap: Unrecoverable Defect
    }

    Rework --> MachiningRunning
    Scrap --> [*]
    Pass --> FinishedGoodsStore
    FinishedGoodsStore --> Dispatched
    Dispatched --> [*]

```

---

## 5. Tenant Onboarding & Hardware Calibration Flow

```mermaid
flowchart LR
    Start([Tenant Onboarding]) --> AdminPortal[Tenant Admin Studio]

    subgraph Step 1: Workflow Configuration
        AdminPortal --> BuildStates[1. Define Pipeline States & Steps]
        BuildStates --> AssignApprovals[2. Bind Approval Roles & Gatekeeper Rules]
    end

    subgraph Step 2: Hardware Onboarding
        AssignApprovals --> RegisterDevice[3. Register Device / Machine]
        RegisterDevice --> SelectAdapter[4. Select Protocol: OPC UA / MQTT / Modbus / REST]
        SelectAdapter --> MapFields[5. Map Sensor Fields to Standard Event Schema]
    end

    MapFields --> Ready([Tenant Live Execution Ready])

```

---

## 6. Core Database Schema Strategy (PostgreSQL)

- **`tenants`**: Enterprise client profile, subscription tier, global configuration.
- **`workflows`**: Dynamic state machine templates created by factory admins.
- **`workflow_states`**: Individual steps (e.g., `FEASIBILITY`, `TOOL_PREP`, `MACHINING`) with approval requirements.

- **`devices`**: Machine registry (CNCs, Presetters, Scanners) linked to specific adapters.

- **`device_mappings`**: Mapping rules translating raw machine JSON attributes to standardized fields.
- **`work_orders`**: Active instances moving through workflow state nodes.

- **`state_logs`**: Immutable audit log capturing user signatures, hardware triggers, and timestamps.

- **`telemetry_events`**: High-throughput storage for machine performance, cycle time, and tool wear metrics.

Here is the complete end-to-end (E2E) User UI flow, detailing screen-by-screen interactions, inputs, triggers, and state changes across all key personas.

---

### E2E User UI System Flow

```
 [ Phase 1: Admin Setup ] ──► [ Phase 2: Sales & Eng ] ──► [ Phase 3: PPC Planning ]
                                                                   │
 [ Phase 6: Exec Dashboard ] ◄── [ Phase 5: Quality & Dispatch ] ◄──┴── [ Phase 4: Shop Floor ]

```

---

#### Phase 1: Tenant Setup & Calibration (Admin Portal)

- **Screen 1.1: Visual Workflow Builder Canvas**
- **UI Action:** Admin drags state nodes (`Order Ingestion` $\rightarrow$ `Feasibility` $\rightarrow$ `Tool Prep` $\rightarrow$ `CNC Machining` $\rightarrow$ `Quality Gate` $\rightarrow$ `Dispatch`) onto a node canvas.

- **Config Inputs:** Defines gatekeeper conditions and RBAC constraints per node (e.g., node `Quality Gate` requires approval from role `QUALITY_INSPECTOR`).

- **Screen 1.2: Hardware & Adapter Calibration Hub**
- **UI Action:** Clicks **"+ Register Device"**, selects communication protocol (OPC UA, MQTT, Modbus, REST).

- **Field Mapping:** Maps raw machine telemetry outputs (e.g., `spindle_rpm` $\rightarrow$ `Spindle Speed`, `cut_cycles` $\rightarrow$ `Tool Wear Count`).

---

#### Phase 2: Order Creation & Feasibility (Sales & Engineering)

- **Screen 2.1: Work Order Creation Portal**
- **UI Action:** Sales/Account Manager enters customer details, uploads CAD files/drawings, specifies quantities, and clicks **"Create Work Order"**.

- **UI Output:** Work Order card is generated in `FEASIBILITY_CHECK` state on the engineering Kanban board.

- **Screen 2.2: Engineering Review & Feasibility Modal**
- **UI Action:** Engineer opens the Work Order, reviews 3D CAD preview, verifies tooling/material feasibility, and clicks **"Approve Feasibility"**.

- **UI Feedback:** State badge updates to `FEASIBILITY_APPROVED` and automatically notifies PPC Planning.

---

#### Phase 3: Production Planning & Resource Assignment (PPC Portal)

- **Screen 3.1: PPC Master Scheduling Board**
- **UI Action:** Planner assigns work order to a machine group, sets production timelines, and generates parallel resource sub-tasks.

- **UI Output:** Two parallel child tasks are spawned:

1. **Tool Crib Task:** `PREPARE_CUTTING_TOOLS`

2. **Warehouse Task:** `RESERVE_RAW_MATERIAL`

---

#### Phase 4: Shop Floor Preparation & Execution (Operator Touch UIs)

- **Screen 4.1: Tool Room Mobile/Tablet UI**
- **UI Action:** Tool operator views auto-generated pickup list, retrieves tools, and measures them on the physical Tool Presetter.

- **Hardware Trigger:** Tool Presetter sends measurement payload over HAL. Screen automatically updates offset indicators ($X, Z, \text{radius}$) to green without manual data entry.

- **Screen 4.2: Station Execution UI (CNC Operator Terminal)**
- **UI Action:** Operator scans physical Work Order QR code on a rugged station terminal.

- **UI Gatekeeper Check:** UI verifies _Tool Preset = Complete_ AND _Material Issued = Complete_. **"Sync Offsets & Start Machine"** button unlocks.

- **Live Execution View:** Displays real-time spindle load gauges, feed rates, remaining cycle time, and a one-touch **"Report Downtime / Alert Supervisor"** button.

---

#### Phase 5: Quality Inspection & Dispatch (Quality & Warehouse Portal)

- **Screen 5.1: In-Process & Final Quality Modal (Tablet UI)**
- **UI Action:** Quality Inspector gets a push notification: _"Quality Check Pending for WO #1042."_
- **UI Input:** Enters measured dimensions into form fields or syncs digital caliper data.

- **UI Decision:** Selects **"Pass"** + inputs digital PIN signature.

- **UI Output:** Work order automatically transitions to `FINISHED_GOODS_STORE`.

- **Screen 5.2: Warehouse & Dispatch Portal**
- **UI Action:** Warehouse operator scans finished goods barcode, attaches shipping documents/BOL, and clicks **"Confirm Dispatch"**.

- **UI Output:** Order transitions to `DISPATCHED` (ERP webhook triggered to close work order).

---

#### Phase 6: Executive Overview & Real-time Monitoring (Plant Manager Dashboard)

- **Screen 6.1: Live Plant Command Center**
- **UI Views:** Real-time Overall Equipment Effectiveness (OEE) widgets, machine status grid (Green = Active, Yellow = Idle, Red = Down), active bottleneck alerts, and predictive tool failure warnings.
