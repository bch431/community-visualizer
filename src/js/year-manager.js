export class YearManager {
    constructor(zRangeMode = 'fixed', baseZRange = 20) {
        this.minYear = null;
        this.maxYear = null;
        this.zRangeMode = zRangeMode;
        this.baseZRange = baseZRange;
        this.yearUpdatedCallbacks = [];
    }
    
    calculateYearRange(nodes) {
        const years = nodes
            .map(node => node.year || node.data?.year)
            .filter(year => year !== undefined && year !== null);
            
        if (years.length === 0) {
            this.minYear = 2010;
            this.maxYear = 2023;
        } else {
            this.minYear = Math.min(...years);
            this.maxYear = Math.max(...years);
        }
        
        this.yearUpdatedCallbacks.forEach(callback => callback(
            this.minYear, 
            this.maxYear,
            this.getZRange()
        ));
        
        return { 
            minYear: this.minYear, 
            maxYear: this.maxYear,
            zRange: this.getZRange()
        };
    }
    
    getZRange() {
        if (this.zRangeMode === 'dynamic') {
            return (this.maxYear - this.minYear) + 1;
        } else {
            return this.baseZRange;
        }
    }
    
    yearToZ(year) {
        const zRange = this.getZRange();
        
        if (this.minYear === null || this.maxYear === null || this.minYear === this.maxYear) {
            return 0;
        }
        
        return ((year - this.minYear) / (this.maxYear - this.minYear)) * zRange - (zRange / 2);
    }
    
    zToYear(z) {
        const zRange = this.getZRange();
        
        if (this.minYear === null || this.maxYear === null || this.zRange === 0) {
            return this.minYear || 2010;
        }
        
        return Math.round(((z + zRange / 2) / zRange) * (this.maxYear - this.minYear) + this.minYear);
    }
    
    onYearRangeUpdate(callback) {
        this.yearUpdatedCallbacks.push(callback);
        return () => {
            this.yearUpdatedCallbacks = this.yearUpdatedCallbacks.filter(cb => cb !== callback);
        };
    }
    
    setZRangeMode(mode, baseZRange = null) {
        this.zRangeMode = mode;
        if (baseZRange !== null) {
            this.baseZRange = baseZRange;
        }
        
        // Notify subscribers about the change
        if (this.minYear !== null && this.maxYear !== null) {
            this.yearUpdatedCallbacks.forEach(callback => callback(
                this.minYear, 
                this.maxYear,
                this.getZRange()
            ));
        }
    }
}
