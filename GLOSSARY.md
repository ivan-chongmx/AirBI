# AirBI

AirBI lets a person control a Power BI report with hand movements in front of a webcam.

## Language

**Report**:
The multi-page Power BI document that AirBI displays and controls.
_Avoid_: Dashboard (in Power BI, a dashboard is a different, single-page item)

**Gesture**:
A hand pose or hand movement that AirBI recognises. It is either a Pose or a Swipe.
_Avoid_: Action, signal

**Pose**:
A Gesture made by holding the hand in one shape, such as a closed fist.
_Avoid_: Sign, static gesture

**Swipe**:
A Gesture made by moving the hand sideways across the camera's view.
_Avoid_: Wave, flick

**Command**:
A change AirBI makes to the Report, such as moving to the next page. Each Gesture triggers exactly one Command.
_Avoid_: Action, event
