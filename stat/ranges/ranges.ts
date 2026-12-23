namespace $ {

	export class $giper_baza_stat_ranges extends $mol_object {
		
		static levels = [
			[ 'Months', 12, 60 * 60 * 24 * 31, ( now: $mol_time_moment )=> now.month! ],
			[ 'Days', 31, 60 * 60 * 24, ( now: $mol_time_moment )=> now.day! ],
			[ 'Hours', 24, 60 * 60, ( now: $mol_time_moment )=> now.hour! ],
			[ 'Minutes', 60, 60, ( now: $mol_time_moment )=> now.minute! ],
			[ 'Seconds', 60, 1, ( now: $mol_time_moment )=> Math.floor( now.second! ) ],
		] as const
		
		@ $mol_mem_key
		series_val( key: string, next?: readonly number[] ): readonly number[] | null {
			return next ?? null
		}
		
		@ $mol_mem_key
		Series( key: string ) {
			return $giper_baza_stat_series.make({ val: next => this.series_val( key, next ) })
		}
		
		_last_instant = 0
		_last_second = null as null | number
		_last_val = 0

		tick_instant( val: number, now = new $mol_time_moment ) {

			const second = Math.floor( now.valueOf() / 1000 )
			if( second === this._last_second ) this._last_instant -= this._last_val

			if( this._last_second !== null ) {
				for( let skip = Math.max( this._last_second + 1, second - 60 ); skip < second; ++skip ) {
					this.tick_integral( this._last_instant += this._last_val, new $mol_time_moment( skip * 1000 ) )
				}
			}

			this._last_second = second
			this._last_val = val

			this.tick_integral( this._last_instant += val, now )
		}

		tick_integral( val: number, now = new $mol_time_moment ) {

			for( const [ key, count, , slot ] of $giper_baza_stat_ranges.levels ) {
				this.Series( key ).tick( slot( now ), val, count )
			}
			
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
			
			return $giper_baza_stat_ranges.levels.flatMap(
				( [ key, count, range ] )=> pick( this.Series( key ), count, range )
			).reverse()
		}

	}
	
}
