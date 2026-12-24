namespace $ {

	export class $giper_baza_stat_ranges extends $mol_object {
		
		static levels: Record< string, { count: number, range: number, slot: ( now: $mol_time_moment )=> number } > = {
			Months: { count: 12, range: 60 * 60 * 24 * 31, slot: now => now.month! },
			Days: { count: 31, range: 60 * 60 * 24, slot: now => now.day! },
			Hours: { count: 24, range: 60 * 60, slot: now => now.hour! },
			Minutes: { count: 60, range: 60, slot: now => now.minute! },
			Seconds: { count: 60, range: 1, slot: now => Math.floor( now.second! ) },
		}
		
		@ $mol_mem_key
		series_val( key: string, next?: readonly number[] ): readonly number[] | null {
			return next ?? null
		}
		
		@ $mol_mem_key
		Series( key: string ) {
			return $giper_baza_stat_series.make({ val: next => this.series_val( key, next ) })
		}
		
		_last_instant = 0
		_last_moment = null as null | $mol_time_moment

		tick_instant( val: number, now = new $mol_time_moment ) {

			const span = this._last_moment ? ( now.valueOf() - this._last_moment.valueOf() ) / 1000 : 1
			this._last_moment = now

			this.tick_integral( this._last_instant += val * span, now )
		}

		tick_integral( val: number, now = new $mol_time_moment ) {

			const levels = $giper_baza_stat_ranges.levels
			for( const key in levels ) this.Series( key ).tick( levels[ key ].slot( now ), val, levels[ key ].count )

		}
		
		@ $mol_mem
		series() {
			
			function pick( Series: $giper_baza_stat_series | null, length: number, range: number ) {
				
				const values = Series?.values() ?? [ 0 ]
				let series = Array.from( { length }, ( _, i )=> values[ i ] )
				
				let start = 0
				let max = 0
				
				for( let i = 0; i < series.length; ++i ) {
					if( series[i] < max ) continue
					max = series[i]
					start = i + 1
				}
				
				if( start ) series = [ ... series.slice( start ), ... series.slice( 0, start - 1 ) ]
				
				let last = series[0]
				
				series = series.slice(1).map( val => {
					
					try {
					
						if( last === 0 || val < last ) return 0
						return ( val - last ) / range
						
					} finally {
						last = Math.max( val, last )
					}
					
				} )
				
				return series
			}
			
			const levels = $giper_baza_stat_ranges.levels
			const series = [] as number[]
			for( const key in levels ) series.push( ... pick( this.Series( key ), levels[ key ].count, levels[ key ].range ) )

			return series.reverse()
		}

	}
	
}
