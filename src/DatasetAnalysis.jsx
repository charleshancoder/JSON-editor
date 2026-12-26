import React, { useMemo, useState } from "react";
import {
  describeObjectProperties,
  summarizeRecords,
} from "./jsonAnalysis.js";

const maxCategoryCount = 8;
const histogramBinCount = 8;

function formatNumber(value) {
  return new Intl.NumberFormat(undefined, { maximumSignificantDigits: 5 }).format(
    value,
  );
}

function getCategoryCounts(records, fieldName) {
  const counts = new Map();
  for (const record of records) {
    const value = record[fieldName];
    if (value === null || value === undefined) continue;
    const key = JSON.stringify(value);
    const current = counts.get(key) ?? { label: String(value), count: 0 };
    current.count += 1;
    counts.set(key, current);
  }

  const sorted = [...counts.values()].sort((left, right) => right.count - left.count);
  if (sorted.length <= maxCategoryCount) return sorted;
  const visible = sorted.slice(0, maxCategoryCount - 1);
  const otherCount = sorted
    .slice(maxCategoryCount - 1)
    .reduce((total, item) => total + item.count, 0);
  return [...visible, { label: "Other", count: otherCount }];
}

function getNumericBins(records, fieldName) {
  const values = records
    .map((record) => record[fieldName])
    .filter((value) => typeof value === "number" && Number.isFinite(value));
  if (values.length === 0) return [];

  let min = Infinity;
  let max = -Infinity;
  for (const value of values) {
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  if (min === max) return [{ start: min, end: max, count: values.length }];

  const binWidth = (max - min) / histogramBinCount;
  const bins = Array.from({ length: histogramBinCount }, (_, index) => ({
    start: min + binWidth * index,
    end: index === histogramBinCount - 1 ? max : min + binWidth * (index + 1),
    count: 0,
  }));
  for (const value of values) {
    const index = Math.min(Math.floor((value - min) / binWidth), bins.length - 1);
    bins[index].count += 1;
  }
  return bins;
}

function CategoryChart({ records, fieldName }) {
  const categories = getCategoryCounts(records, fieldName);
  const maxCount = Math.max(...categories.map((item) => item.count), 1);

  return (
    <svg
      className="analysis-chart category-chart"
      viewBox={`0 0 440 ${categories.length * 30 + 12}`}
      role="img"
      aria-label={`Frequency chart for ${fieldName}`}
    >
      <title>Frequency of values in {fieldName}</title>
      {categories.map((item, index) => {
        const y = index * 30 + 4;
        const width = (item.count / maxCount) * 250;
        return (
          <g key={item.label}>
            <title>{`${item.label}: ${item.count}`}</title>
            <text x="0" y={y + 13} className="analysis-chart-label">
              {item.label.length > 16 ? `${item.label.slice(0, 15)}…` : item.label}
            </text>
            <rect x="150" y={y} width={width} height="18" rx="2" />
            <text x={158 + width} y={y + 13} className="analysis-chart-count">
              {item.count}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function NumericChart({ records, fieldName }) {
  const bins = getNumericBins(records, fieldName);
  const maxCount = Math.max(...bins.map((bin) => bin.count), 1);
  const gap = bins.length > 1 ? 3 : 0;
  const barWidth = (400 - gap * (bins.length - 1)) / bins.length;

  return (
    <svg
      className="analysis-chart numeric-chart"
      viewBox="0 0 420 190"
      role="img"
      aria-label={`Numeric distribution chart for ${fieldName}`}
    >
      <title>Distribution of {fieldName}</title>
      <line x1="8" y1="156" x2="412" y2="156" />
      {bins.map((bin, index) => {
        const height = (bin.count / maxCount) * 125;
        const x = 10 + index * (barWidth + gap);
        const y = 156 - height;
        return (
          <g key={`${bin.start}-${index}`}>
            <title>{`${formatNumber(bin.start)}–${formatNumber(bin.end)}: ${bin.count}`}</title>
            <rect x={x} y={y} width={barWidth} height={height} />
            {bins.length < 4 && (
              <text x={x + barWidth / 2} y="174" textAnchor="middle">
                {bin.count}
              </text>
            )}
          </g>
        );
      })}
      <text x="10" y="184" className="analysis-chart-axis">
        {formatNumber(bins[0].start)}
      </text>
      <text x="410" y="184" textAnchor="end" className="analysis-chart-axis">
        {formatNumber(bins.at(-1).end)}
      </text>
    </svg>
  );
}

function RecordAnalysis({ datasets, selectedDataset, onSelectDataset }) {
  const [selectedFieldName, setSelectedFieldName] = useState("");
  const summary = useMemo(
    () => summarizeRecords(selectedDataset.records),
    [selectedDataset],
  );
  const chartableFields = summary.fields.filter(
    (field) =>
      (field.type === "number" && field.numericStats) ||
      field.type === "string" ||
      field.type === "boolean",
  );
  const selectedField =
    chartableFields.find((field) => field.name === selectedFieldName) ??
    chartableFields[0];

  return (
    <div className="analysis-records">
      <div className="analysis-controls">
        <label htmlFor="analysis-dataset">Dataset</label>
        <select
          id="analysis-dataset"
          value={selectedDataset.pathKey}
          onChange={(event) => onSelectDataset(event.target.value)}
        >
          {datasets.map((dataset) => (
            <option key={dataset.pathKey} value={dataset.pathKey}>
              {dataset.label} · {dataset.records.length} rows
            </option>
          ))}
        </select>
      </div>

      <div className="analysis-summary-grid" aria-label="Dataset summary">
        <div>
          <strong>Records</strong>
          <span>{summary.rowCount}</span>
        </div>
        <div>
          <strong>Fields</strong>
          <span>{summary.fields.length}</span>
        </div>
      </div>

      <section className="analysis-section" aria-labelledby="field-profile-title">
        <h2 id="field-profile-title">Field profile</h2>
        {summary.fields.length > 0 ? (
          <div className="analysis-table-wrap">
            <table className="analysis-table">
              <thead>
                <tr>
                  <th scope="col">Field</th>
                  <th scope="col">Type</th>
                  <th scope="col">Missing</th>
                  <th scope="col">Null</th>
                  <th scope="col">Distinct</th>
                  <th scope="col">Numeric range / average</th>
                </tr>
              </thead>
              <tbody>
                {summary.fields.map((field) => (
                  <tr key={field.name}>
                    <th scope="row">{field.name}</th>
                    <td>
                      <span className="analysis-inline-meta">
                        <span>{field.type}</span>
                        {field.arrayNullCount > 0 && (
                          <span
                            className="analysis-null-badge"
                            title={`Contains ${field.arrayNullCount} null ${
                              field.arrayNullCount === 1 ? "item" : "items"
                            } inside array values`}
                          >
                            {field.arrayNullCount} null
                          </span>
                        )}
                      </span>
                    </td>
                    <td>{field.missingCount}</td>
                    <td>
                      {field.nullCount > 0 ? (
                        <span
                          className="analysis-null-badge"
                          title={`${field.nullCount} null ${
                            field.nullCount === 1 ? "value" : "values"
                          }`}
                        >
                          {field.nullCount}
                        </span>
                      ) : (
                        field.nullCount
                      )}
                    </td>
                    <td>{field.distinctCount}</td>
                    <td>
                      {field.numericStats
                        ? `${formatNumber(field.numericStats.min)}–${formatNumber(field.numericStats.max)} · avg ${formatNumber(field.numericStats.average)}`
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="analysis-empty">This dataset has no fields to profile.</p>
        )}
      </section>

      <section className="analysis-section" aria-labelledby="chart-title">
        <div className="analysis-chart-heading">
          <div>
            <h2 id="chart-title">Quick chart</h2>
            <p>Choose a field to see its distribution or value frequency.</p>
          </div>
          {chartableFields.length > 0 && (
            <label className="visually-hidden" htmlFor="analysis-chart-field">
              Chart field
            </label>
          )}
          {chartableFields.length > 0 && (
            <select
              id="analysis-chart-field"
              value={selectedField?.name ?? ""}
              onChange={(event) => setSelectedFieldName(event.target.value)}
            >
              {chartableFields.map((field) => (
                <option key={field.name} value={field.name}>
                  {field.name} · {field.type}
                </option>
              ))}
            </select>
          )}
        </div>
        {selectedField ? (
          <div className="analysis-chart-wrap">
            {selectedField.type === "number" ? (
              <NumericChart records={selectedDataset.records} fieldName={selectedField.name} />
            ) : (
              <CategoryChart records={selectedDataset.records} fieldName={selectedField.name} />
            )}
            <p className="analysis-chart-note">
              {selectedField.type === "number"
                ? "Numeric values grouped into ranges."
                : "Most common values; remaining values are grouped as Other."}
            </p>
          </div>
        ) : (
          <p className="analysis-empty">
            No simple numeric, text, or boolean fields are available to chart.
          </p>
        )}
      </section>
    </div>
  );
}

function ObjectAnalysis({ objects, selectedObject, onSelectObject }) {
  const properties = useMemo(
    () => describeObjectProperties(selectedObject.value),
    [selectedObject],
  );

  return (
    <div className="object-analysis">
      <div className="analysis-controls">
        <label htmlFor="analysis-object">Object</label>
        <select
          id="analysis-object"
          value={selectedObject.pathKey}
          onChange={(event) => onSelectObject(event.target.value)}
        >
          {objects.map((object) => (
            <option key={object.pathKey} value={object.pathKey}>
              {object.label} · {Object.keys(object.value).length}{" "}
              {Object.keys(object.value).length === 1 ? "property" : "properties"}
            </option>
          ))}
        </select>
      </div>
      <div className="analysis-summary-grid" aria-label="Object summary">
        <div>
          <strong>Path</strong>
          <span className="analysis-object-path">{selectedObject.label}</span>
        </div>
        <div>
          <strong>Properties</strong>
          <span>{properties.length}</span>
        </div>
      </div>
      <section className="analysis-section" aria-labelledby="object-properties-title">
        <h2 id="object-properties-title">Properties</h2>
        {properties.length > 0 ? (
          <div className="analysis-table-wrap">
            <table className="analysis-table object-properties-table">
              <thead>
                <tr>
                  <th scope="col">Property</th>
                  <th scope="col">Type</th>
                  <th scope="col">Example value</th>
                </tr>
              </thead>
              <tbody>
                {properties.map((property) => (
                  <tr key={property.name}>
                    <th scope="row">{property.name}</th>
                    <td>{property.type}</td>
                    <td>
                      <span className="analysis-inline-meta">
                        <code>{property.exampleValue}</code>
                        {property.nullCount > 0 && (
                          <span
                            className="analysis-null-badge"
                            title={`Contains ${property.nullCount} null ${
                              property.nullCount === 1 ? "item" : "items"
                            }`}
                          >
                            {property.nullCount} null
                          </span>
                        )}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="analysis-empty">This object has no properties.</p>
        )}
      </section>
    </div>
  );
}

export default function DatasetAnalysis({
  datasets,
  selectedDataset,
  onSelectDataset,
  objects,
  selectedObject,
  onSelectObject,
}) {
  const [activeView, setActiveView] = useState(
    datasets.length > 0 ? "records" : "objects",
  );

  return (
    <div className="analysis-content">
      <div className="analysis-subviews" role="group" aria-label="Analysis view">
        <button
          className="analysis-subview"
          type="button"
          aria-pressed={activeView === "records"}
          disabled={datasets.length === 0}
          onClick={() => setActiveView("records")}
        >
          Records
          {datasets.length > 0 && (
            <span className="analysis-tab-count">{datasets.length}</span>
          )}
        </button>
        <button
          className="analysis-subview"
          type="button"
          aria-pressed={activeView === "objects"}
          onClick={() => setActiveView("objects")}
        >
          Objects
          <span className="analysis-tab-count">{objects.length}</span>
        </button>
      </div>
      {activeView === "records" ? (
        selectedDataset ? (
          <RecordAnalysis
            datasets={datasets}
            selectedDataset={selectedDataset}
            onSelectDataset={onSelectDataset}
          />
        ) : (
          <p className="analysis-empty">No record arrays are available in this JSON.</p>
        )
      ) : selectedObject ? (
        <ObjectAnalysis
          objects={objects}
          selectedObject={selectedObject}
          onSelectObject={onSelectObject}
        />
      ) : (
        <p className="analysis-empty">No objects are available in this JSON.</p>
      )}
      <p className="analysis-footnote">
        Types and examples come from the current JSON. All analysis stays in this browser.
      </p>
    </div>
  );
}
